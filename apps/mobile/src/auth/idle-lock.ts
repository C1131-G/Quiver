const MINUTE_MS = 60_000;
const MIN_LOCK_MINUTES = 5;
const MAX_LOCK_MINUTES = 60;
export const DEFAULT_LOCK_MINUTES = 15;

/** Whether the phone has been left alone long enough to ask for the password. */
export const shouldLock = (lastTouchAt: number, now: number, minutes: number) =>
  now - lastTouchAt >= minutes * MINUTE_MS;

/** The setting is kept between 5 and 60 minutes; junk falls back to 15. */
export const lockMinutes = (value: number) =>
  Number.isFinite(value)
    ? Math.min(MAX_LOCK_MINUTES, Math.max(MIN_LOCK_MINUTES, Math.round(value)))
    : DEFAULT_LOCK_MINUTES;
