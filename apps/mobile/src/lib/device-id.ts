import { randomUUID } from "expo-crypto";

import { secureStorage } from "./secure-storage";

const DEVICE_ID_KEY = "quiverscore.device-id";

let cached: string | undefined;

/**
 * A stable id for this phone, made once. It labels sign-ins and every arrow
 * it records, so the admin can tell devices apart (coach specification §11).
 */
export const getDeviceId = async () => {
  if (cached) {
    return cached;
  }
  const stored = await secureStorage.getItem(DEVICE_ID_KEY);
  if (stored) {
    cached = stored;
    return stored;
  }
  const created = randomUUID();
  await secureStorage.setItem(DEVICE_ID_KEY, created);
  cached = created;
  return created;
};
