import { z } from "zod";

/**
 * A sign-out made with no signal is kept on the phone and reported at the
 * next sign-in, with the time it really happened (coach spec §4, activity
 * log). Storage and the report are passed in so the rule is testable.
 */
export interface PendingLogout {
  at: string;
  deviceId: string;
  /** Who signed out; the log entry belongs to them. */
  userId: string;
}

export const serialisePendingLogout = (pending: PendingLogout) =>
  JSON.stringify(pending);

const pendingLogoutSchema = z.object({
  at: z.iso.datetime({ offset: true }),
  deviceId: z.string(),
  userId: z.string(),
});

export const parsePendingLogout = (
  raw: string | null
): PendingLogout | undefined => {
  if (!raw) {
    return;
  }
  try {
    const parsed = pendingLogoutSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    // A damaged entry is replaced by the next sign-out saving a new one.
  }
};

export const flushPendingLogout = async ({
  clear,
  read,
  send,
  userId,
}: {
  clear: () => Promise<void>;
  read: () => Promise<string | null>;
  send: (report: PendingLogout) => Promise<boolean>;
  /** The coach now signed in; the report is only theirs to send. */
  userId: string;
}) => {
  const pending = parsePendingLogout(await read());
  if (pending?.userId === userId && (await send(pending))) {
    await clear();
  }
};
