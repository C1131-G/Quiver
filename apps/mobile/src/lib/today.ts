const pad = (value: number) => String(value).padStart(2, "0");

const isoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Today on the phone's calendar, as the database stores dates. */
export const today = () => isoDate(new Date());

/** How far back the Completed group of My Sessions reaches. */
const COMPLETED_LOOKBACK_DAYS = 30;

export const lookbackStart = () => {
  const start = new Date();
  start.setDate(start.getDate() - COMPLETED_LOOKBACK_DAYS);
  return isoDate(start);
};
