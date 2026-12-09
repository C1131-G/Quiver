import { eq, useLiveQuery } from "@tanstack/react-db";
import type { AllowedMode, EntryMode } from "@workspace/shared/submission";
import { isEntryMode, modeForSession } from "@workspace/shared/submission";

import { useScorerDb } from "@/db/scorer-db-context";

/**
 * How the session is entered. The plan can fix it; otherwise the coach picks
 * once. A session started without a plan keeps the free, session-wise way
 * it always had. `undefined` means the coach still has to choose.
 */
export const useEntryModeOfSession = (sessionId: string) => {
  const { db } = useScorerDb();
  const { data: session } = useLiveQuery({
    query: (query) =>
      query
        .from({ session: db.sessions })
        .where(({ session: row }) => eq(row.id, sessionId))
        .findOne(),
    queryKey: ["scoring", "entry-mode", sessionId],
  });
  const templateId = session?.template_id ?? "";
  const { data: template } = useLiveQuery({
    query: (query) =>
      query
        .from({ template: db.sessionTemplates })
        .where(({ template: row }) => eq(row.id, templateId))
        .findOne(),
    queryKey: ["scoring", "entry-mode-template", templateId],
  });
  const allowed: AllowedMode = template?.submission_mode ?? "coach_chooses";
  const picked = isEntryMode(session?.entry_mode)
    ? session.entry_mode
    : undefined;
  const fixed = modeForSession(allowed, picked);
  const mode: EntryMode | undefined =
    fixed ?? (templateId === "" ? "session_wise" : undefined);
  return { allowed, mode };
};
