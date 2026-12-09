import type { EntryMode } from "@workspace/shared/submission";

import type { ScorerDb } from "@/db/scorer-db";

import type { EndRef } from "./actions";
import { readEnd, writeLocally } from "./actions";

/**
 * Marks the end submitted so the next one can open; the sync sends it with
 * the arrows, so the dashboard's live ranking moves after every round.
 */
export const submitEnd = async (db: ScorerDb, ref: EndRef) => {
  const { end } = readEnd(db, ref);
  if (!end || end.submitted_at) {
    return false;
  }
  await writeLocally(db, () => {
    db.ends.update(end.id, (draft) => {
      draft.submitted_at = new Date().toISOString();
    });
  });
  return true;
};

/**
 * Opens a submitted end for changes again, until the session is submitted.
 * The reason goes to the audit log with every change made to it.
 */
export const reopenEnd = async (db: ScorerDb, ref: EndRef, reason: string) => {
  const { end } = readEnd(db, ref);
  if (!end?.submitted_at) {
    return false;
  }
  await writeLocally(db, () => {
    db.ends.update(end.id, (draft) => {
      draft.submitted_at = null;
      draft.reopen_reason = reason.trim();
    });
  });
  return true;
};

/** Records how this session is entered; the server keeps the first choice. */
export const setEntryMode = async (
  db: ScorerDb,
  sessionId: string,
  mode: EntryMode
) => {
  await writeLocally(db, () => {
    db.sessions.update(sessionId, (draft) => {
      draft.entry_mode = mode;
      draft.updated_at = new Date().toISOString();
    });
  });
};
