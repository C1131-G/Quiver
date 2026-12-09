// The admin-users request, shared by the Edge Function (which validates it)
// and the desktop app (which sends it), so the two cannot drift. Deno maps
// "zod" through admin-users/deno.json; the web app resolves the workspace's.

import { z } from "zod";

// Password rules from the coach specification §4.3. They sit in this file so
// Deno, Next.js and Metro all load them without a second import path.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

const LETTER = /\p{L}/u;
const DIGIT = /\d/u;

/** What is wrong with the password, or nothing when it is acceptable. */
export const passwordProblem = (password: string) => {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  }
  if (!LETTER.test(password)) {
    return "Password needs at least one letter.";
  }
  if (!DIGIT.test(password)) {
    return "Password needs at least one number.";
  }
  // Callers read "no problem" as undefined, so the return stays explicit.
  // oxlint-disable-next-line unicorn/no-useless-undefined
  return undefined;
};

const loginId = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9][a-z0-9._-]{2,31}$/u,
    "Login ID must be 3–32 characters: letters, numbers, dot, dash or underscore."
  );
const password = z.string().superRefine((value, context) => {
  const problem = passwordProblem(value);
  if (problem) {
    context.addIssue({ code: "custom", message: problem });
  }
});
// Contact details are optional; blank means none.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();
const contact = {
  bowDisciplineId: z.number().int().positive().nullable().optional(),
  email: z
    .union([z.literal(""), z.email().max(254)])
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional(),
  phone: optionalText(32),
};
const fullName = z.string().trim().min(1, "Name is required.").max(120);
const userId = z.uuid();

export const createSchema = z.object({
  action: z.literal("create"),
  ...contact,
  fullName,
  loginId,
  password,
  role: z.enum(["admin", "scorer"]),
});
export const updateSchema = z.object({
  action: z.literal("update"),
  ...contact,
  fullName,
  userId,
});
export const setActiveSchema = z.object({
  action: z.literal("setActive"),
  isActive: z.boolean(),
  userId,
});
export const resetPasswordSchema = z.object({
  action: z.literal("resetPassword"),
  password,
  userId,
});
export const adminUsersRequestSchema = z.discriminatedUnion("action", [
  createSchema,
  updateSchema,
  setActiveSchema,
  resetPasswordSchema,
]);

/** What the app sends, before the function trims and lower-cases it. */
export type AdminUsersRequest = z.input<typeof adminUsersRequestSchema>;

/**
 * What the function answers with, validated on both sides. Create, rename
 * and activation return the changed profile; a password reset changes no
 * list data, so it answers `{ ok: true }`.
 */
export const adminUsersProfileSchema = z.object({
  created_at: z.iso.datetime({ offset: true }),
  full_name: z.string(),
  id: z.uuid(),
  is_active: z.boolean(),
  login_id: z.string(),
  must_change_password: z.boolean().optional(),
  role: z.enum(["admin", "scorer"]),
  updated_at: z.iso.datetime({ offset: true }),
});
export const adminUsersResponseSchema = z.union([
  z.object({ profile: adminUsersProfileSchema }),
  z.object({ ok: z.literal(true) }),
]);
export type AdminUsersResponse = z.output<typeof adminUsersResponseSchema>;
