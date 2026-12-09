import type { EntryMode } from "@workspace/shared/submission";

/** What the server needs to settle two phones changing the same arrow. */
export const arrowStamp = (
  deviceId: string,
  mode: EntryMode | undefined,
  now: Date
) => ({
  device_id: deviceId,
  entered_at: now.toISOString(),
  entry_mode: mode ?? null,
});
