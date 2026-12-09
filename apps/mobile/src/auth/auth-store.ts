import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createAtom } from "@tanstack/react-store";
import {
  isScorerRole,
  readableSignInError,
  usernameToEmail,
} from "@workspace/shared/accounts";
import { z } from "zod";

import { getDeviceId } from "@/lib/device-id";
import { supabaseEnv } from "@/lib/env";
import { secureStorage } from "@/lib/secure-storage";
import { AUTH_STORAGE_KEY, supabase } from "@/lib/supabase";

import {
  clearDeviceTrust,
  readTrustedUntil,
  saveOfflineUnlock,
  saveTrust,
} from "./device-settings";
import {
  gateStatus,
  recordFailure,
  recordLogout,
  recordSuccess,
} from "./login-gate";
import { flushPendingLogout, serialisePendingLogout } from "./pending-logout";
import { lockedMessage, wrongPasswordMessage } from "./sign-in-messages";
import { isTrusted } from "./trusted-device";

/** Who is signed in. Local data is kept per scorer, keyed by `userId`. */
export interface Scorer {
  email: string;
  userId: string;
}

export type AuthState =
  | { status: "loading" }
  | { status: "signed-in"; scorer: Scorer }
  | { status: "signed-out" };

export const authAtom = createAtom<AuthState>({ status: "loading" });

export const NOT_CONFIGURED =
  "Sign-in is not configured for this build. Contact your administrator.";

const ADMIN_ACCOUNT =
  "This is an admin account. Admins sign in to SSAIT_Scorekeeper on a computer; SSAIT_Scorekeeper is for coaches.";

const toScorer = (user: {
  email?: string | undefined;
  id: User["id"];
}): Scorer => ({
  email: user.email ?? "",
  userId: user.id,
});

/** Just enough of the stored session to know who was signed in. */
const storedSessionSchema = z.object({
  user: z.object({
    app_metadata: z.record(z.string(), z.unknown()),
    email: z.string().optional(),
    id: z.string().min(1),
  }),
});

/**
 * With no signal, Supabase cannot refresh an expired token and reports no
 * session, yet keeps it in storage for when the connection is back. The
 * scorer is still signed in, so read who that is from storage directly.
 */
const readStoredScorer = async () => {
  const stored = await secureStorage.getItem(AUTH_STORAGE_KEY);
  if (!stored) {
    return null;
  }
  let json: unknown;
  try {
    json = JSON.parse(stored);
  } catch {
    return null;
  }
  const parsed = storedSessionSchema.safeParse(json);
  if (!(parsed.success && isScorerRole(parsed.data.user.app_metadata))) {
    return null;
  }
  return toScorer(parsed.data.user);
};

const applySession = (session: Session | null) => {
  if (session && isScorerRole(session.user.app_metadata)) {
    authAtom.set({ scorer: toScorer(session.user), status: "signed-in" });
  } else {
    authAtom.set({ status: "signed-out" });
  }
};

// INITIAL_SESSION is handled by restoreSession, which also covers offline.
const TRACKED_EVENTS = new Set<AuthChangeEvent>([
  "SIGNED_IN",
  "SIGNED_OUT",
  "TOKEN_REFRESHED",
  "USER_UPDATED",
]);

const PENDING_LOGOUT_KEY = "pending-logout";

/** Sends a sign-out kept from an earlier offline session; never blocks sign-in. */
const reportPendingLogout = async (userId: string) => {
  try {
    await flushPendingLogout({
      clear: async () => {
        await secureStorage.removeItem(PENDING_LOGOUT_KEY);
      },
      read: async () => await secureStorage.getItem(PENDING_LOGOUT_KEY),
      send: ({ at, deviceId }) => recordLogout(deviceId, at),
      userId,
    });
  } catch {
    // The report stays on the phone for the next sign-in.
  }
};

/**
 * Tells the activity log this phone signed out. Short, and it never blocks
 * signing out: with no signal the sign-out is kept on the phone and reported
 * at that coach's next sign-in, with the time it happened.
 */
const reportLogout = async () => {
  try {
    const deviceId = await getDeviceId();
    const { data } = (await supabase?.auth.getSession()) ?? {};
    if (await recordLogout(deviceId)) {
      return;
    }
    if (data?.session) {
      await secureStorage.setItem(
        PENDING_LOGOUT_KEY,
        serialisePendingLogout({
          at: new Date().toISOString(),
          deviceId,
          userId: data.session.user.id,
        })
      );
    }
  } catch {
    // Signing out must never wait on the log.
  }
};

/**
 * Signs out on this phone only. The server session is revoked when online;
 * offline, the local session is dropped anyway so the phone can change hands.
 */
export const signOut = async () => {
  if (!supabase) {
    return;
  }
  await reportLogout();
  await clearDeviceTrust();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    await secureStorage.removeItem(AUTH_STORAGE_KEY);
    authAtom.set({ status: "signed-out" });
  }
};

const loadSession = async () => {
  if (!supabase) {
    authAtom.set({ status: "signed-out" });
    return;
  }
  try {
    // A session past its trusted window ends here; scores stay on the phone.
    if (!isTrusted(await readTrustedUntil(), new Date())) {
      await signOut();
      return;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error && isAuthRetryableFetchError(error)) {
      const scorer = await readStoredScorer();
      authAtom.set(
        scorer ? { scorer, status: "signed-in" } : { status: "signed-out" }
      );
      return;
    }
    applySession(data.session);
  } catch {
    authAtom.set({ status: "signed-out" });
  }
};

/**
 * Loads the saved session, then follows sign-in, sign-out and refreshes.
 * Returns the cleanup that stops listening.
 */
export const restoreSession = () => {
  const subscription = supabase?.auth.onAuthStateChange((event, session) => {
    if (TRACKED_EVENTS.has(event)) {
      applySession(session);
    }
  }).data.subscription;
  loadSession();
  return () => subscription?.unsubscribe();
};

/**
 * Signs in with a username; returns an error message, or null. The account's
 * lockout is checked first and wrong passwords are counted, so five wrong
 * ones lock it for fifteen minutes. With no connection the sign-in goes
 * ahead unchecked, since nothing can be counted.
 */
export const signIn = async (
  username: string,
  password: string,
  remember = true
) => {
  if (!(supabase && supabaseEnv)) {
    return NOT_CONFIGURED;
  }
  const { auth } = supabase;
  const loginId = username.trim().toLowerCase();
  const [deviceId, before] = await Promise.all([
    getDeviceId(),
    gateStatus(loginId),
  ]);
  if (before?.lockedUntil) {
    return lockedMessage(before.lockedUntil, new Date());
  }
  const { data, error } = await auth.signInWithPassword({
    email: usernameToEmail(username, supabaseEnv.loginDomain),
    password,
  });
  if (error) {
    if (!error.message.toLowerCase().includes("invalid login credentials")) {
      return readableSignInError(error.message);
    }
    const after = await recordFailure(loginId, deviceId);
    return after
      ? wrongPasswordMessage(after.attemptsLeft)
      : readableSignInError(error.message);
  }
  if (!isScorerRole(data.user.app_metadata)) {
    await auth.signOut({ scope: "local" });
    return ADMIN_ACCOUNT;
  }
  await Promise.all([
    recordSuccess(loginId, deviceId),
    reportPendingLogout(data.user.id),
    saveTrust(remember),
    saveOfflineUnlock(password),
  ]);
  return null;
};
