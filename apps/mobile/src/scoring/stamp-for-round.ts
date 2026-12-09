import { isEntryMode } from "@workspace/shared/submission";

import type { ScorerDb } from "@/db/scorer-db";
import { getDeviceId } from "@/lib/device-id";

import { arrowStamp } from "./arrow-stamp";

/** The stamp for an arrow entered now in the given round. */
export const stampForRound = async (db: ScorerDb, roundId: string) => {
  const sessionId = db.rounds.get(roundId)?.session_id;
  const mode = sessionId ? db.sessions.get(sessionId)?.entry_mode : undefined;
  return arrowStamp(
    await getDeviceId(),
    isEntryMode(mode) ? mode : undefined,
    new Date()
  );
};
