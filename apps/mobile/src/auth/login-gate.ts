import { supabase } from "@/lib/supabase";

export interface GateStatus {
  attemptsLeft: number;
  lockedUntil: string | null;
}

const toStatus = (
  rows: { attempts_left: number; locked_until: string | null }[] | null
): GateStatus | null => {
  const [row] = rows ?? [];
  return row
    ? { attemptsLeft: row.attempts_left, lockedUntil: row.locked_until }
    : null;
};

/** Where the account stands before a sign-in; null when it can't be reached. */
export const gateStatus = async (loginId: string) => {
  if (!supabase) {
    return null;
  }
  const { data, error } = await supabase.rpc("login_gate_status", {
    p_login_id: loginId,
  });
  return error ? null : toStatus(data);
};

/** Records a wrong password and returns the new standing. */
export const recordFailure = async (loginId: string, deviceId: string) => {
  if (!supabase) {
    return null;
  }
  const { data, error } = await supabase.rpc("record_login_failure", {
    p_device_id: deviceId,
    p_login_id: loginId,
  });
  return error ? null : toStatus(data);
};

/** Clears earlier wrong passwords once the sign-in really worked. */
export const recordSuccess = async (loginId: string, deviceId: string) => {
  await supabase?.rpc("record_login_success", {
    p_device_id: deviceId,
    p_login_id: loginId,
  });
};

export const requestPasswordReset = async (loginId: string) => {
  if (!supabase) {
    return false;
  }
  const { error } = await supabase.rpc("request_password_reset", {
    p_login_id: loginId,
  });
  return !error;
};

const LOGOUT_WAIT_MS = 2000;

/**
 * Reports a sign-out; true once the server has it. Gives up after two
 * seconds so a bad connection never delays sign-out. A report sent later
 * carries the time the sign-out really happened.
 */
export const recordLogout = async (deviceId: string, at?: string) => {
  if (!supabase) {
    return false;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOGOUT_WAIT_MS);
  try {
    const { error } = await supabase
      .rpc(
        "record_logout",
        at === undefined
          ? { p_device_id: deviceId }
          : { p_at: at, p_device_id: deviceId }
      )
      .abortSignal(controller.signal);
    return !error;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};
