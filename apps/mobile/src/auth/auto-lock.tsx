import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, View } from "react-native";

import { readLockMinutes } from "./device-settings";
import { DEFAULT_LOCK_MINUTES, shouldLock } from "./idle-lock";
import { LockScreen } from "./lock-screen";

const CHECK_EVERY_MS = 15_000;

/**
 * Locks the app after the configured idle time. Timers pause in the
 * background, so the check compares clock times on a short interval and
 * whenever the app comes back to the foreground.
 */
export const AutoLock = ({
  children,
  email,
}: {
  children: ReactNode;
  email: string;
}) => {
  const lastTouch = useRef(0);
  const minutes = useRef(DEFAULT_LOCK_MINUTES);
  const [locked, setLocked] = useState(false);

  const checkIdle = useCallback(async () => {
    minutes.current = await readLockMinutes();
    if (shouldLock(lastTouch.current, Date.now(), minutes.current)) {
      setLocked(true);
    }
  }, []);

  useEffect(
    // oxlint-disable-next-line prefer-arrow-callback -- named for stack traces and the effects skill
    function watchIdleTime() {
      lastTouch.current = Date.now();
      const timer = setInterval(checkIdle, CHECK_EVERY_MS);
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") {
          checkIdle();
        }
      });
      return () => {
        clearInterval(timer);
        subscription.remove();
      };
    },
    [checkIdle]
  );

  if (locked) {
    return (
      <LockScreen
        email={email}
        onUnlock={() => {
          lastTouch.current = Date.now();
          setLocked(false);
        }}
      />
    );
  }
  return (
    <View
      className="flex-1"
      onTouchStart={() => {
        lastTouch.current = Date.now();
      }}
    >
      {children}
    </View>
  );
};
