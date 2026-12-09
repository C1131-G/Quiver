import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from "expo-crypto";

import { secureStorage } from "@/lib/secure-storage";

import { DEFAULT_LOCK_MINUTES, lockMinutes } from "./idle-lock";
import { trustDeadline } from "./trusted-device";

const TRUSTED_UNTIL_KEY = "quiverscore.trusted-until";
const LOCK_MINUTES_KEY = "quiverscore.lock-minutes";
const UNLOCK_KEY = "quiverscore.unlock-hash";

export const saveTrust = (remember: boolean) =>
  secureStorage.setItem(TRUSTED_UNTIL_KEY, trustDeadline(new Date(), remember));

export const readTrustedUntil = async () =>
  (await secureStorage.getItem(TRUSTED_UNTIL_KEY)) ?? undefined;

export const clearDeviceTrust = async () => {
  await secureStorage.removeItem(TRUSTED_UNTIL_KEY);
  await secureStorage.removeItem(UNLOCK_KEY);
};

export const readLockMinutes = async () => {
  const stored = await secureStorage.getItem(LOCK_MINUTES_KEY);
  return stored === null ? DEFAULT_LOCK_MINUTES : lockMinutes(Number(stored));
};

export const saveLockMinutes = (minutes: number) =>
  secureStorage.setItem(LOCK_MINUTES_KEY, String(lockMinutes(minutes)));

const hashPassword = (salt: string, password: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

/**
 * Keeps a salted hash of the password so the phone can unlock offline at the
 * range. The hash never leaves the phone and is dropped at sign-out.
 */
export const saveOfflineUnlock = async (password: string) => {
  const salt = randomUUID();
  const hash = await hashPassword(salt, password);
  await secureStorage.setItem(UNLOCK_KEY, `${salt}:${hash}`);
};

export const verifyOfflineUnlock = async (password: string) => {
  const stored = await secureStorage.getItem(UNLOCK_KEY);
  const separator = stored?.indexOf(":") ?? -1;
  if (!stored || separator < 0) {
    return false;
  }
  const salt = stored.slice(0, separator);
  return (await hashPassword(salt, password)) === stored.slice(separator + 1);
};
