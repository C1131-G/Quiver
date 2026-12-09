import { describe, expect, it } from "bun:test";

import {
  flushPendingLogout,
  parsePendingLogout,
  serialisePendingLogout,
} from "./pending-logout";

const PENDING = {
  at: "2026-12-09T08:00:00.000Z",
  deviceId: "phone-1",
  userId: "coach-a",
};

describe("a sign-out that could not be reported", () => {
  it("survives being stored and read back", () => {
    expect(parsePendingLogout(serialisePendingLogout(PENDING))).toEqual(
      PENDING
    );
  });

  it("ignores anything that is not a saved sign-out", () => {
    expect(parsePendingLogout(null)).toBeUndefined();
    expect(parsePendingLogout("not json")).toBeUndefined();
    expect(
      parsePendingLogout('{"at":1,"deviceId":"x","userId":"u"}')
    ).toBeUndefined();
    expect(
      parsePendingLogout('{"at":"yesterday","deviceId":"x","userId":"u"}')
    ).toBeUndefined();
  });
});

describe("reporting it at the next sign-in", () => {
  it("sends the saved time and forgets it once the server has it", async () => {
    const sent: unknown[] = [];
    let stored: string | null = serialisePendingLogout(PENDING);
    await flushPendingLogout({
      clear: () => {
        stored = null;
        return Promise.resolve();
      },
      read: () => Promise.resolve(stored),
      send: (report) => {
        sent.push(report);
        return Promise.resolve(true);
      },
      userId: "coach-a",
    });
    expect(sent).toEqual([PENDING]);
    expect(stored).toBeNull();
  });

  it("keeps it for the next time when the server does not take it", async () => {
    let stored: string | null = serialisePendingLogout(PENDING);
    await flushPendingLogout({
      clear: () => {
        stored = null;
        return Promise.resolve();
      },
      read: () => Promise.resolve(stored),
      send: () => Promise.resolve(false),
      userId: "coach-a",
    });
    expect(stored).toBe(serialisePendingLogout(PENDING));
  });

  it("waits for the coach who signed out, not whoever signs in next", async () => {
    let calls = 0;
    await flushPendingLogout({
      clear: () => {
        calls += 1;
        return Promise.resolve();
      },
      read: () => Promise.resolve(serialisePendingLogout(PENDING)),
      send: () => {
        calls += 1;
        return Promise.resolve(true);
      },
      userId: "coach-b",
    });
    expect(calls).toBe(0);
  });

  it("does nothing when nothing is waiting", async () => {
    let calls = 0;
    await flushPendingLogout({
      clear: () => {
        calls += 1;
        return Promise.resolve();
      },
      read: () => Promise.resolve(null),
      send: () => {
        calls += 1;
        return Promise.resolve(true);
      },
      userId: "coach-a",
    });
    expect(calls).toBe(0);
  });
});
