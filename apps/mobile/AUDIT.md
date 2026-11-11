# SSAIT_Scorekeeper mobile audit

This review traced sign-in and scorer isolation, athlete selection and reference data, scheduled and ad hoc session setup, scoring and correction actions, submit/cancel/discard behavior, synchronization recovery, and local analytics. It was a source review with automated checks; Android and iOS device workflows were not exercised because `adb` and `emulator` are unavailable in the environment.

## Fixed findings

- **Sync state could claim success during a server failure (high).** A failed sync or history pull sets the phase to `retrying`. With no queued score changes, the status line previously said “All scores sent.” It now reports a failed server check, shows active checks, and only uses the settled indicator while idle. Four focused cases cover these labels in `src/sync/sync-status.test.ts`.
- **Password visibility action was mislabeled (medium).** The accessible label always said “Show password,” including after visibility was enabled. It now changes to “Hide password” while visible.
- **Divider colors used an unrecognized utility (low).** The lint check found seven `bg-border` classes that generated no Tailwind style. They now use the supported foreground tint token.

## Reviewed flows and remaining recommendations

- Scoring actions write locally with their outbox changes in a transaction. Undo, delete, clear, submit, cancel, and discard have explicit guards or confirmations. No concrete scoring correctness issue was established by source review.
- Per-scorer SQLite ownership and sign-out behavior follow the documented isolation model. No account-mixing issue was established.
- Analytics are based on local completed-session history and support offline viewing. No discrepancy with the documented product behavior was established.
- **Recommended next validation (high):** run on Android and iOS devices. Exercise offline score entry, force-close/restart, reconnection and sync, server rejection and retry, and switching scorer accounts on a shared phone. These behaviors are high impact and source review cannot prove platform lifecycle behavior.
- **Recommended next validation (medium):** check narrow Android screens and large system text against session setup and the scoring keypad, then verify Android back navigation through nested routes and dialogs. No definite layout failure was reproduced in this environment.
- No speculative feature additions were supported by the review; keep new capabilities out of the implementation until scorer evidence identifies a need.
- **Expo package patch drift (resolved):** Expo's SDK-aware installer aligned `expo`, `expo-constants`, `expo-crypto`, `expo-dev-client`, `expo-linking`, `expo-router`, and `expo-sqlite` with the installed SDK 57 patch versions. Typecheck and tests pass after the update.
- **TanStack persistence adapter compatibility (high):** the installed `@tanstack/expo-db-sqlite-persistence@0.2.23` declares `expo-sqlite` peer support as `^55.0.10`, which excludes SDK 57. The current adapter release candidate adds SDK 57 peer support but upgrading to it produced widespread TanStack DB type errors in the mobile app, so it was reverted. Keep the stable adapter and its peer warning until TanStack publishes a compatible stable release or its API migration is completed. Expo Doctor's only remaining finding is the intentional React split documented below.
- **Duplicate React report (expected):** Expo Doctor also reports React 19.2.3 in the mobile workspace and React 19.2.4 at the repository root. The root `AGENTS.md` explicitly documents this split as necessary for React Native compatibility, and says Metro and TypeScript redirect imports to the mobile copy. Retain this configuration until both apps can use the same React version.

## Checks

- `bun run --cwd apps/mobile test`: 47 passed.
- `bun run --cwd apps/mobile typecheck`: passed.
- `bunx ultracite check apps/mobile/src`: passed, with the existing complexity warning in `src/scoring/scoring-screen.tsx`.
- `bunx expo-doctor`: 20/21 checks passed after dependency alignment. The remaining finding is the intentional React split described above.
