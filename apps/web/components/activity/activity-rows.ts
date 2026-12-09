import { z } from "zod";

export const ACTIVITY_EVENTS = [
  "login",
  "logout",
  "login_failed",
  "password_changed",
  "password_reset",
  "account_locked",
  "account_unlocked",
  "score_changed",
] as const;

export type ActivityEvent = (typeof ACTIVITY_EVENTS)[number];

export const EVENT_LABELS = {
  account_locked: "Account locked",
  account_unlocked: "Account unlocked",
  login: "Signed in",
  login_failed: "Wrong password",
  logout: "Signed out",
  password_changed: "Password changed",
  password_reset: "Password reset",
  score_changed: "Score changed",
} as const satisfies Record<ActivityEvent, string>;

export const activityRowSchema = z.object({
  at: z.string(),
  detail: z.record(z.string(), z.unknown()),
  device_id: z.string().nullable(),
  event: z.enum(ACTIVITY_EVENTS),
  id: z.number(),
  login_id: z.string().nullable(),
});

export type ActivityRow = z.output<typeof activityRowSchema>;

const detailText = z.union([z.string(), z.number()]).transform(String);

const detailValue = (detail: ActivityRow["detail"], key: string) => {
  const parsed = detailText.safeParse(detail[key]);
  return parsed.success ? parsed.data : undefined;
};

/** One line saying what happened, for the few events that carry detail. */
export const describeActivity = (row: ActivityRow) => {
  if (row.event !== "score_changed") {
    return "";
  }
  const place = `round ${detailValue(row.detail, "round_no") ?? "?"}, end ${detailValue(row.detail, "end_no") ?? "?"}, arrow ${detailValue(row.detail, "arrow_no") ?? "?"}`;
  return `${detailValue(row.detail, "old_value") ?? "-"} → ${detailValue(row.detail, "new_value") ?? "-"} (${place})`;
};

export const CSV_HEADER = [
  "Date",
  "Time",
  "User ID",
  "Event",
  "Device",
  "Detail",
];

export const activityCsvRows = (rows: readonly ActivityRow[]) =>
  rows.map((row) => {
    const at = new Date(row.at);
    return [
      at.toLocaleDateString("en-CA"),
      at.toLocaleTimeString("en-GB"),
      row.login_id ?? "",
      EVENT_LABELS[row.event],
      row.device_id ?? "",
      describeActivity(row),
    ];
  });
