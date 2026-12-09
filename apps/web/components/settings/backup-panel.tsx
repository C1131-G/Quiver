"use client";

import { Button } from "@workspace/ui/components/button";
import { useTransition } from "react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";

const PAGE_SIZE = 200;
const REVOKE_DELAY_MS = 10_000;

/** Every session with its rounds, ends and arrows, a page at a time. */
const fetchAllSessions = async () => {
  const supabase = createClient();
  const sessions: unknown[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    // Each page depends on how full the last one was, so they run in turn.
    // oxlint-disable-next-line eslint/no-await-in-loop
    const { data, error } = await supabase
      .from("sessions")
      .select("*, rounds(*, ends(*, arrows(*)))")
      .order("started_at")
      .range(start, start + PAGE_SIZE - 1);
    if (error) {
      throw new Error("Could not read the sessions for the backup.");
    }
    sessions.push(...data);
    if (data.length < PAGE_SIZE) {
      return sessions;
    }
  }
};

const buildBackup = async () => {
  const supabase = createClient();
  const [athletes, templates, sessions] = await Promise.all([
    supabase.from("athletes").select("*"),
    supabase
      .from("session_templates")
      .select("*, rounds:session_template_rounds(*)"),
    fetchAllSessions(),
  ]);
  if (athletes.error || templates.error) {
    throw new Error("Could not read the data for the backup.");
  }
  return {
    athletes: athletes.data,
    createdAt: new Date().toISOString(),
    format: "ssait-scorekeeper-backup-1",
    sessionPlans: templates.data,
    sessions,
  };
};

/** A full copy of athletes, plans and scores the admin can keep (spec §11). */
export const BackupPanel = () => {
  const [pending, startTransition] = useTransition();
  const download = () =>
    startTransition(async () => {
      try {
        const backup = await buildBackup();
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(backup, null, 2)], {
            type: "application/json",
          })
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = `scorekeeper-backup-${backup.createdAt.slice(0, 10)}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
        toast.success("Backup ready. Choose where to save it.");
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Could not make the backup."
        );
      }
    });
  return (
    <div className="space-y-2">
      <h2 className="text-xl font-semibold">Backup</h2>
      <p className="text-muted-foreground text-sm">
        A JSON copy of every athlete, plan and score. Importing a backup is not
        available yet.
      </p>
      <Button disabled={pending} onClick={download} variant="outline">
        {pending ? "Preparing…" : "Download backup"}
      </Button>
    </div>
  );
};
