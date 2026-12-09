"use client";

import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ProjectorScreenIcon,
  TrashIcon,
} from "@phosphor-icons/react";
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
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { Textarea } from "@workspace/ui/components/textarea";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAthletes } from "@/components/athletes/use-athletes";
import { DataTable } from "@/components/data-table/data-table";
import { createDataTableColumnHelper } from "@/components/data-table/data-table-features";
import { PageHeader } from "@/components/page-header";
import { SessionAdminMenu } from "@/components/sessions/session-admin-menu";
import {
  SESSION_TYPE_LABELS,
  VENUE_LABELS,
} from "@/components/sessions/session-labels";
import { SessionStatusBadge } from "@/components/sessions/session-status-badge";
import { sessionHref } from "@/components/sessions/sessions-href";
import {
  useResetSession,
  useTrashTemplateSessions,
} from "@/components/sessions/use-session-admin";
import { formatDayDate } from "@/lib/format";
import { openScoreboard } from "@/lib/open-scoreboard";
import type { SessionSummary } from "@/lib/supabase/table-rows";

import { useTemplateResults } from "./use-template-results";
import { useDeleteTemplate, useTemplates } from "./use-templates";

interface ResultRow {
  athleteId: string;
  athleteName: string;
  idNo: string;
  summary: SessionSummary | null;
}

const column = createDataTableColumnHelper<ResultRow>();

const NONE = "—";

const columns = column.columns([
  column.accessor("athleteName", {
    cell: ({ row }) =>
      row.original.summary ? (
        <Link
          className="font-medium underline-offset-4 hover:underline"
          href={sessionHref(row.original.summary.id)}
        >
          {row.original.athleteName}
        </Link>
      ) : (
        <span className="font-medium">{row.original.athleteName}</span>
      ),
    header: "Athlete",
    sortFn: "text",
  }),
  column.accessor("idNo", { header: "ID", sortFn: "text" }),
  column.accessor((row) => row.summary?.total_points ?? -1, {
    cell: ({ row }) =>
      row.original.summary ? (
        <span className="tabular-nums">
          {row.original.summary.total_points ?? 0}
          <span className="text-muted-foreground">
            {" "}
            / {row.original.summary.max_points ?? 0}
          </span>
        </span>
      ) : (
        <span className="text-muted-foreground">{NONE}</span>
      ),
    header: "Score",
    id: "score",
    sortFn: "basic",
  }),
  column.accessor((row) => row.summary?.avg_arrow ?? -1, {
    cell: ({ row }) => (
      <span className="tabular-nums">
        {row.original.summary?.avg_arrow?.toFixed(2) ?? NONE}
      </span>
    ),
    header: "Avg / arrow",
    id: "avg",
    sortFn: "basic",
  }),
  column.accessor((row) => row.summary?.ten_plus_x_count ?? -1, {
    cell: ({ row }) => (
      <span className="tabular-nums">
        {row.original.summary?.ten_plus_x_count ?? NONE}
      </span>
    ),
    header: "10 + X",
    id: "tenPlusX",
    sortFn: "basic",
  }),
  column.accessor((row) => row.summary?.x_count ?? -1, {
    cell: ({ row }) => (
      <span className="tabular-nums">
        {row.original.summary?.x_count ?? NONE}
      </span>
    ),
    header: "X",
    id: "x",
    sortFn: "basic",
  }),
  column.accessor((row) => row.summary?.status ?? "not_started", {
    cell: ({ row }) =>
      row.original.summary?.status ? (
        <SessionStatusBadge status={row.original.summary.status} />
      ) : (
        <Badge variant="secondary">Not started</Badge>
      ),
    header: "Status",
    id: "status",
    sortFn: "text",
  }),
  column.accessor((row) => row.summary?.scorer_name ?? "", {
    header: "Scorer",
    id: "scorer",
    sortFn: "text",
  }),
  column.display({
    cell: ({ row }) =>
      row.original.summary?.status ? (
        <div className="flex justify-end">
          <SessionAdminMenu
            target={{
              athleteName: row.original.athleteName,
              id: row.original.summary.id,
              scorerId: row.original.summary.scorer_id,
              status: row.original.summary.status,
            }}
          />
        </div>
      ) : null,
    enableSorting: false,
    header: () => <span className="sr-only">Actions</span>,
    id: "actions",
  }),
]);

const ResetAllDialog = ({
  onOpenChange,
  open,
  sessions,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  sessions: SessionSummary[];
}) => {
  const id = useId();
  const mutation = useResetSession();
  const [reason, setReason] = useState("");
  const [failed, setFailed] = useState(false);
  const ready = reason.trim().length > 0 && !mutation.isPending;

  const submit = async () => {
    setFailed(false);
    try {
      await Promise.all(
        sessions.map((session) =>
          mutation.mutateAsync({
            reason: reason.trim(),
            sessionId: session.id,
          })
        )
      );
      setReason("");
      onOpenChange(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) {
              void submit();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Reset all sessions?</DialogTitle>
            <DialogDescription>
              Clears every score of the {sessions.length} started sessions and
              reopens them. The removed scores stay in each session history.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor={id}>Reason</FieldLabel>
            <Textarea
              id={id}
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              required
              value={reason}
            />
          </Field>
          {failed ? (
            <FieldError>
              Could not reset every session. Some may already be cleared.
            </FieldError>
          ) : null}
          <DialogFooter>
            <Button disabled={!ready} type="submit" variant="destructive">
              {mutation.isPending ? "Resetting…" : "Reset all"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const DeleteAllDialog = ({
  onOpenChange,
  open,
  templateId,
  title,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  templateId: string;
  title: string;
}) => {
  const router = useRouter();
  const trash = useTrashTemplateSessions();
  const remove = useDeleteTemplate();
  const pending = trash.isPending || remove.isPending;
  const error = trash.error ?? remove.error;

  const confirm = async () => {
    try {
      await trash.mutateAsync(templateId);
      await remove.mutateAsync(templateId);
      onOpenChange(false);
      router.replace("/schedule");
    } catch {
      // The error shows in the dialog.
    }
  };

  return (
    <AlertDialog
      onOpenChange={(next) => {
        trash.reset();
        remove.reset();
        onOpenChange(next);
      }}
      open={open}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {title}?</AlertDialogTitle>
          <AlertDialogDescription>
            The schedule is removed and every session started from it moves to
            Trash, where an admin can restore it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? <FieldError>{error.message}</FieldError> : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}
            variant="destructive"
          >
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

const showScoreboard = async (templateId: string) => {
  try {
    await openScoreboard(templateId);
  } catch {
    toast.error("Could not open the scoreboard. Try again.");
  }
};

export const TemplateResultsSkeleton = () => (
  <div aria-busy="true" className="flex flex-col gap-2">
    <Skeleton className="mb-4 h-10 w-64" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
  </div>
);

/** Every athlete's result for one scheduled session. */
export const TemplateResults = ({ templateId }: { templateId: string }) => {
  const templates = useTemplates();
  const results = useTemplateResults(templateId);
  const athletes = useAthletes();
  const [dialog, setDialog] = useState<"delete" | "reset" | null>(null);

  const template = templates.data?.find((row) => row.id === templateId);
  const rows = useMemo<ResultRow[]>(() => {
    if (!(template && results.data && athletes.data)) {
      return [];
    }
    const byAthlete = new Map(
      results.data.flatMap((summary) =>
        summary.athlete_id ? [[summary.athlete_id, summary] as const] : []
      )
    );
    const named = new Map(
      athletes.data.map((athlete) => [athlete.id, athlete])
    );
    const ids = new Set([
      ...template.athletes.map((row) => row.athlete_id),
      ...byAthlete.keys(),
    ]);
    return [...ids].map((athleteId) => {
      const summary = byAthlete.get(athleteId) ?? null;
      const athlete = named.get(athleteId);
      return {
        athleteId,
        athleteName: athlete?.full_name ?? summary?.athlete_name ?? "Athlete",
        idNo: athlete?.id_no ?? summary?.id_no ?? "",
        summary,
      };
    });
  }, [athletes.data, results.data, template]);

  const error = templates.error ?? results.error ?? athletes.error;
  if (error) {
    return (
      <p className="text-destructive text-sm" role="alert">
        {error.message}
      </p>
    );
  }
  if (templates.isPending || results.isPending || athletes.isPending) {
    return <TemplateResultsSkeleton />;
  }
  if (!template) {
    return (
      <p className="text-muted-foreground text-sm">
        This scheduled session no longer exists.
      </p>
    );
  }
  const started = rows.flatMap((row) => (row.summary ? [row.summary] : []));

  return (
    <div>
      <Button
        className="mb-4 -ml-2"
        nativeButton={false}
        render={<Link href="/schedule" />}
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden="true" data-icon="inline-start" />
        Schedule
      </Button>
      <PageHeader
        action={
          <>
            <Button
              onClick={() => showScoreboard(template.id)}
              variant="outline"
            >
              <ProjectorScreenIcon
                aria-hidden="true"
                data-icon="inline-start"
              />
              Open scoreboard
            </Button>
            <Button
              disabled={started.length === 0}
              onClick={() => setDialog("reset")}
              variant="outline"
            >
              <ArrowCounterClockwiseIcon
                aria-hidden="true"
                data-icon="inline-start"
              />
              Reset all
            </Button>
            <Button onClick={() => setDialog("delete")} variant="outline">
              <TrashIcon aria-hidden="true" data-icon="inline-start" />
              Delete
            </Button>
          </>
        }
        description={`${formatDayDate(template.session_date)} · ${SESSION_TYPE_LABELS[template.session_type]} · ${VENUE_LABELS[template.venue]}`}
        title={template.title}
      />
      <DataTable
        columns={columns}
        empty={
          <p className="text-muted-foreground text-sm">
            No athletes on this plan.
          </p>
        }
        getRowId={(row) => row.athleteId}
        initialSorting={[{ desc: false, id: "athleteName" }]}
        label={`Results for ${template.title}`}
        rows={rows}
      />
      <ResetAllDialog
        onOpenChange={(open) => setDialog(open ? "reset" : null)}
        open={dialog === "reset"}
        sessions={started}
      />
      <DeleteAllDialog
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
        open={dialog === "delete"}
        templateId={template.id}
        title={template.title}
      />
    </div>
  );
};
