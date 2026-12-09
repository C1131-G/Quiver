const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const ISO_DATE = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u;

/** The three-letter day name of a calendar date, or "" when it is not one. */
/**
 * "Wed 2026-12-09": a session's date with its day name (coach spec §6.1).
 * Worked out in UTC so the day never shifts with the viewer's time zone.
 */
export const weekdayOf = (isoDate: string) => {
  const parts = ISO_DATE.exec(isoDate)?.groups;
  if (!parts) {
    return "";
  }
  const date = new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))
  );
  const matches =
    date.getUTCMonth() === Number(parts.month) - 1 &&
    date.getUTCDate() === Number(parts.day);
  return matches ? DAY_NAMES[date.getUTCDay()] : "";
};

/** "Wed 2026-12-09": a session date with its day name (coach spec §6.1). */
export const withWeekday = (isoDate: string) => {
  const day = weekdayOf(isoDate);
  return day ? `${day} ${isoDate}` : isoDate;
};
