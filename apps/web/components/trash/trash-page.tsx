"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";

import { athleteKeys } from "@/components/athletes/use-athletes";
import { PageHeader } from "@/components/page-header";
import { performanceKeys } from "@/components/performance/use-performance";
import { sessionKeys } from "@/components/sessions/use-sessions";
import { createClient } from "@/lib/supabase/client";

type TrashKind = "athlete" | "session";
interface TrashedRecord {
  id: string;
  label: string;
  kind: TrashKind;
  secondary: string;
  trashedAt: string;
}

const trashKeys = { all: ["trash"] as const };
const athleteTrashRowsSchema = z.array(
  z.object({
    full_name: z.string(),
    id: z.uuid(),
    id_no: z.string(),
    trashed_at: z.iso.datetime({ offset: true }).nullable(),
  })
);
const sessionTrashRowsSchema = z.array(
  z.object({
    athlete: z.object({ full_name: z.string() }).nullable(),
    id: z.uuid(),
    session_date: z.iso.date(),
    title: z.string().nullable(),
    trashed_at: z.iso.datetime({ offset: true }).nullable(),
  })
);

const fetchTrash = async (): Promise<TrashedRecord[]> => {
  const supabase = createClient();
  const [athletes, sessions] = await Promise.all([
    supabase
      .from("athletes")
      .select("id, full_name, id_no, trashed_at")
      .not("trashed_at", "is", null)
      .order("trashed_at", { ascending: false }),
    supabase
      .from("sessions")
      .select(
        "id, title, session_date, trashed_at, athlete:athletes(full_name)"
      )
      .not("trashed_at", "is", null)
      .order("trashed_at", { ascending: false }),
  ]);
  if (athletes.error || sessions.error) {
    throw new Error("Could not load Trash. Try again.");
  }
  const athleteRows = athleteTrashRowsSchema.parse(athletes.data ?? []);
  const sessionRows = sessionTrashRowsSchema.parse(sessions.data ?? []);
  return [
    ...athleteRows.flatMap((row) =>
      row.trashed_at
        ? [
            {
              id: row.id,
              kind: "athlete" as const,
              label: row.full_name,
              secondary: `Athlete ID ${row.id_no}`,
              trashedAt: row.trashed_at,
            },
          ]
        : []
    ),
    ...sessionRows.flatMap((row) =>
      row.trashed_at
        ? [
            {
              id: row.id,
              kind: "session" as const,
              label: row.title || row.athlete?.full_name || "Scoring session",
              secondary: `Session date ${row.session_date}`,
              trashedAt: row.trashed_at,
            },
          ]
        : []
    ),
  ].toSorted((recordA, recordB) =>
    recordB.trashedAt.localeCompare(recordA.trashedAt)
  );
};

const deleteErrorFor = (record: TrashedRecord, code: string) => {
  if (record.kind === "athlete" && code === "23001") {
    return "This athlete still has session history and cannot be permanently deleted.";
  }
  return record.kind === "athlete"
    ? "Could not permanently delete this athlete."
    : "Could not permanently delete this session.";
};

const RecordRow = ({
  onDelete,
  record,
  onRestore,
}: {
  onDelete: (record: TrashedRecord) => void;
  record: TrashedRecord;
  onRestore: (record: TrashedRecord) => void;
}) => (
  <li className="flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-0">
    <div className="min-w-0">
      <p className="truncate font-medium">{record.label}</p>
      <p className="text-muted-foreground text-sm">
        {record.kind === "athlete" ? "Athlete" : "Session"} · {record.secondary}
      </p>
    </div>
    <div className="flex gap-2">
      <Button onClick={() => onRestore(record)} size="sm" variant="outline">
        Restore
      </Button>
      <Button onClick={() => onDelete(record)} size="sm" variant="destructive">
        Delete permanently
      </Button>
    </div>
  </li>
);

/** Restore a trashed row or permanently remove a session with its score tree. */
export const TrashPage = () => {
  const queryClient = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<TrashedRecord>();
  const query = useQuery({ queryFn: fetchTrash, queryKey: trashKeys.all });
  const restore = useMutation({
    mutationFn: async (record: TrashedRecord) => {
      const supabase = createClient();
      const result =
        record.kind === "athlete"
          ? await supabase
              .from("athletes")
              .update({ trashed_at: null })
              .eq("id", record.id)
          : await supabase
              .from("sessions")
              .update({ trashed_at: null })
              .eq("id", record.id);
      const { error } = result;
      if (error) {
        throw new Error("Could not restore this record.");
      }
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: trashKeys.all }),
        queryClient.invalidateQueries({ queryKey: athleteKeys.all }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
        queryClient.invalidateQueries({ queryKey: performanceKeys.all }),
      ]),
  });
  const remove = useMutation({
    mutationFn: async (record: TrashedRecord) => {
      const supabase = createClient();
      const result =
        record.kind === "athlete"
          ? await supabase.from("athletes").delete().eq("id", record.id)
          : await supabase.from("sessions").delete().eq("id", record.id);
      const { error } = result;
      if (error) {
        throw new Error(deleteErrorFor(record, error.code));
      }
    },
    onSuccess: () => {
      setPendingDelete(undefined);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: trashKeys.all }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
        queryClient.invalidateQueries({ queryKey: performanceKeys.all }),
      ]);
    },
  });

  let recordsContent: ReactNode;
  if (query.isPending) {
    recordsContent = (
      <div aria-busy="true" className="flex flex-col gap-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  } else if (query.data?.length) {
    recordsContent = (
      <ul aria-label="Trashed records" className="divide-y">
        {query.data.map((record) => (
          <RecordRow
            key={`${record.kind}:${record.id}`}
            onDelete={setPendingDelete}
            onRestore={(row) => restore.mutate(row)}
            record={record}
          />
        ))}
      </ul>
    );
  } else {
    recordsContent = (
      <p className="text-muted-foreground text-sm">Trash is empty.</p>
    );
  }

  return (
    <div>
      <PageHeader
        description="Restore records or permanently remove them. Athlete records with session history must keep their history."
        title="Trash"
      />
      {query.error ? (
        <p className="text-destructive text-sm" role="alert">
          {query.error.message}
        </p>
      ) : null}
      {restore.error || remove.error ? (
        <p className="text-destructive text-sm" role="alert">
          {restore.error?.message ?? remove.error?.message}
        </p>
      ) : null}
      {recordsContent}
      <AlertDialog
        onOpenChange={(open) => {
          if (!open) {
            remove.reset();
            setPendingDelete(undefined);
          }
        }}
        open={pendingDelete !== undefined}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Permanently delete {pendingDelete?.label}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.kind === "session"
                ? "This permanently removes the session and all of its recorded arrows."
                : "This permanently removes the athlete only if no sessions reference them."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (pendingDelete) {
                  remove.mutate(pendingDelete);
                }
              }}
              variant="destructive"
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
