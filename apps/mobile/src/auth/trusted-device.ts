const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const REMEMBERED_DAYS = 30;
const UNREMEMBERED_HOURS = 12;

/** When this phone's sign-in stops being trusted (coach spec §4.4). */
export const trustDeadline = (now: Date, remember: boolean) =>
  new Date(
    now.getTime() +
      (remember ? REMEMBERED_DAYS * DAY_MS : UNREMEMBERED_HOURS * HOUR_MS)
  ).toISOString();

/** A session saved before this rule has no deadline and stays trusted. */
export const isTrusted = (deadline: string | undefined, now: Date) =>
  deadline === undefined || now.getTime() < new Date(deadline).getTime();
