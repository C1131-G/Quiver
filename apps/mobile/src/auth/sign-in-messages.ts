const LOCK_MINUTES = 15;
const MS_PER_MINUTE = 60_000;

/** The wrong-password message of coach specification §4.5. */
export const wrongPasswordMessage = (attemptsLeft: number) => {
  const base = "User ID or password is incorrect.";
  if (attemptsLeft <= 0) {
    return `${base} This account is locked for ${LOCK_MINUTES} minutes.`;
  }
  return `${base} ${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"} left.`;
};

/** Minutes are rounded up, so "0 minutes" is never shown. */
export const lockedMessage = (lockedUntil: string, now: Date) => {
  const minutes = Math.max(
    1,
    Math.ceil((new Date(lockedUntil).getTime() - now.getTime()) / MS_PER_MINUTE)
  );
  return `This account is locked. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}, or ask your admin to unlock it.`;
};
