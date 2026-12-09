# SSAIT Coach App specification v1.1: traceability

Maps each requirement of _SSAIT Coach App Functional Specification v1.1_ (Dec 2026) to the GitHub issue that built it and the automated test that covers it. Terminology follows `docs/adr/0001-coach-spec-terminology.md` (spec **Round** = `ends`, spec **Session** = `session_templates` + one `sessions` row per athlete, **Coach** = `scorer`).

**Status key:** ✅ built and has an automated test · 🟡 built, no automated test (reason given) · ❌ not built.

pgTAP files live in `supabase/tests/database/`; `bun test` files sit next to the code.

## §3–§4 Users, login and accounts

| Spec | Requirement | Issue | Test / evidence | Status |
| --- | --- | --- | --- | --- |
| §3 | Coach sees only assigned sessions and athletes | #3, #4 | `coach_scope.test.sql` | ✅ |
| §4.2 | Add coach with name, User ID, phone/email, bow discipline, temporary password | #8 | `login_security.test.sql` (profile contact columns), `packages/shared/src/password.test.ts`; web dialog not unit-tested | 🟡 |
| §4.2 | First login forces a new password | #8 | `login_security.test.sql` (`must_change_password`, `my_account_state`) | ✅ |
| §4.3 | 8+ characters, a letter and a number | #8 | `password.test.ts` | ✅ |
| §4.3 | Passwords hashed, never readable | – | Supabase Auth (not our code) | 🟡 |
| §4.3 | Coach changes own password from Settings | #9 | Settings → Change password reuses the first-login form; screen not unit-tested | 🟡 |
| §4.4 | 5 wrong attempts → 15 min lock; admin unlock | #8 | `login_security.test.sql` | ✅ |
| §4.4 | Forgot password → request to admin | #8 | `login_security.test.sql`; web queue panel not unit-tested | 🟡 |
| §4.4 | Remember this device, 30 days | #9 | `trusted-device.test.ts` | ✅ |
| §4.4 | Auto-lock after 15 min (configurable) | #9 | `idle-lock.test.ts`; lock screen not unit-tested | 🟡 |
| §4.4 | Logout warns about unsent scores, keeps them | #9 | `logout-guard.test.ts` | ✅ |
| §4.4 | Deactivate keeps past entries | #9 | `device_security.test.sql` | ✅ |
| §4.4 | Admin reset + force logout on all devices | #9 | `device_security.test.sql` (sign out everywhere). Reset password and sign out are **two separate admin actions** | 🟡 |
| §4.5 | Login screen: Show/Hide, Remember, Forgot, clear errors | #8, #9 | `sign-in-messages.test.ts` | 🟡 |
| §4.5 | Connection status on the login screen | #15 | Online/Offline line on sign-in; scores waiting to send are only known once signed in | 🟡 |
| §4.6 | Activity log: login, logout, failures, password change, score change with user, date, time, device | #10, #24 | `activity_log.test.sql`, `activity-rows.test.ts`. A sign-out made offline is kept and reported at that coach's next sign-in with its real time (`pending-logout.test.ts`, `activity_log.test.sql`) | ✅ |

## §5–§7 Workflow, session setup, entry modes

| Spec | Requirement | Issue | Test / evidence | Status |
| --- | --- | --- | --- | --- |
| §5 | Admin creates, assigns coaches, publishes session | #3 | `session_setup.test.sql`, `coach_scope.test.sql` | ✅ |
| §6.1 | Name, date, day, time (FN/AN), type, venue, participants, coaches | #3, #23 | `session_setup.test.sql`, `weekday.test.ts` (day name on the date field, schedule table and phone cards) | ✅ |
| §6.2 | Bow type, distance, face, rounds, arrows, number of sessions, allowed entry mode, arrow order | #3, #18, #19 | `session_setup.test.sql`, `session_templates.test.sql`. Arrow order is applied on the phone and dashboard scorecards and the PDF (`scorecard.test.ts`, `score-editor.test.ts`); number of sessions repeats the rounds when starting and scales the scoreboard (`scheduled-sessions.test.ts`, `board.test.ts`) | ✅ |
| §6.3 | Athlete record fields | – | Already present before this work (`athletes`) | 🟡 |
| §7.1 | Round-wise: submit one round, next opens, reopen until final submit, changes logged | #5, #7 | `end_submission.test.sql`, `correction_requests.test.sql`, `entry-gate.test.ts`, `submission.test.ts` | ✅ |
| §7.2 | Session-wise: full grid, any order, draft on device, Submit Session | #5 | `submission.test.ts`, `entry-gate.test.ts` | ✅ |
| §7.3 | Both modes store identical per-arrow records | #5 | `end_submission.test.sql` | ✅ |
| §7.3 | Live ranking counts submitted rounds (round-wise) or completed sessions (session-wise) | #22 | `ranking.test.ts` (`countsInRanking`), `board.test.ts`, `template_standings.test.sql` | ✅ |

## §8 Screens

| Spec | Requirement | Issue | Test / evidence | Status |
| --- | --- | --- | --- | --- |
| §8.2 | My Sessions grouped Today / Upcoming / Completed with status, distance, day | #4, #23 | `scheduled-sessions.test.ts` (`distanceLabel`) | ✅ |
| §8.3 | Session Home: per-athlete round, running total, progress; Round-wise / Session-wise / Rankings / Scorecards / Notes buttons | #4, #6, #12, #20 | `athlete-progress.test.ts`. The buttons are not covered by a test. Scorecards and Notes open the athlete's scoring screen, where the scorecard and the submit note live | 🟡 |
| §8.4 | Header shows target position and session name | #21 | `tab-label.test.ts` | ✅ |
| §8.4 | Score grid, colour keypad, disabled values per face | existing | `arrows.test.ts` (`valuesForFace`), `scorecard.test.ts` | ✅ |
| §8.4 | Delete Arrow, Undo, Delete Round | existing | **No automated test** for `deleteLastArrow`, `undoLastArrow`, `clearEnd` | 🟡 |
| §8.4 | Spec's example grid totals 59/115/170/223/242 | #12 | `scorecard.test.ts` ("specification's scorecard example") | ✅ |
| §8.4 | Live summary bar (total, 10+X, X, average) | existing | no new test | 🟡 |
| §8.5 | Summary before submit, incomplete rounds flagged, note | #6 | `session-summary.test.ts` | ✅ |
| §8.6 | Live ranking and scorecards, all athletes of the assigned plan | #12, #15 | `rankings.test.ts`, `ranking.test.ts`, `template_standings.test.sql`. Other coaches' totals need a connection; offline shows this phone's athletes | ✅ |

## §9–§12 Rules, audit, sync, validation

| Spec | Requirement | Issue | Test / evidence | Status |
| --- | --- | --- | --- | --- |
| §9 | Arrow points, totals, 10+X, X | existing | `arrows.test.ts`, `scorecard.test.ts` | ✅ |
| §9 | Average per arrow to 2 decimals; maximum possible | #12 | `ranking.test.ts` (`average`, `maxPossible`) | ✅ |
| §9 | Round average = running total ÷ completed rounds | #15 | `ranking.test.ts` (`roundAverage`); shown in the phone stats strip and on the web session page | ✅ |
| §9 | Ranking: total → 10+X → X, equal rank | #12 | `ranking.test.ts`, web `board.test.ts` | ✅ |
| §9.1 | Valid values by target face | existing | `arrows.test.ts` | ✅ |
| §10 | Free edits before submission | #5 | `entry-gate.test.ts` | ✅ |
| §10 | After final submit, correction request → admin approve/reject | #7 | `correction_requests.test.sql`, `correction-arrows.test.ts`, `corrections.test.ts` | ✅ |
| §10 | Audit log: old, new, who, when, reason | #7 | `correction_requests.test.sql`, `score_editing.test.sql` | ✅ |
| §11 | Per-arrow record: session, athlete, round, arrow, value, entry mode, coach, device, time | #11 | `sync_conflicts.test.sql`, `arrow-stamp.test.ts` | ✅ |
| §11 | Save on device first, sync later, sync indicator | existing | `push.test.ts`, `sync-status.test.ts` | ✅ |
| §11 | Same round edited on two devices: latest wins, admin alerted | #11 | `sync_conflicts.test.sql` | ✅ |
| §11 | Main app keeps a full backup; import/export sessions | #15 | Settings → Download backup (JSON of athletes, plans, sessions). **No import**; not unit-tested | 🟡 |
| §12 | Round needs exactly the configured arrows; Round N+1 after N | #5 | `end_submission.test.sql`, `entry-gate.test.ts` | ✅ |
| §12 | Submit Session only when complete, or athlete Withdrawn with reason | #5, #6 | `session_withdrawn.test.sql`, `entry-gate.test.ts` | ✅ |
| §12 | Coaches see only their own sessions | #3, #4 | `coach_scope.test.sql`, `least_privilege.test.sql` | ✅ |

## §13 Reports

| Spec | Requirement | Issue | Test / evidence | Status |
| --- | --- | --- | --- | --- |
| §13 | Session ranking list as PDF, CSV, Excel | #13 | `ranking-export.test.ts`, `csv.test.ts` (PDF/Excel files not opened by a test) | 🟡 |
| §13 | Athlete scorecard PDF with coach and athlete signature lines | #13 | `scorecard-pdf.test.ts` | ✅ |
| §13 | Progress over time: total, average, 10+X % | existing | Performance weekly and summary tables, not retested | 🟡 |
| §13 | Round-by-round analysis / fatigue | #13 | `fatigue.test.ts` | ✅ |
| §13 | Athlete comparison | existing | `compare/*.test.ts` | ✅ |
| §13 | Coach notes history | #6, #15 | Web "Coach notes" page, searchable; `use-notes.test.ts` | ✅ |

## §14 Future integration

Out of scope for this release (Athlete360, IANSEO, electronic targets). Arrow plotting already exists independently (`target_x`, `target_y`).

## Known limitations carried into release

- Backup import is not built; only export exists.
- Lockout is enforced by the database functions that the app calls. A client that talks to Supabase Auth directly bypasses it.
- Conflict detection depends on each phone's clock (`entered_at`).
- PDF export uses built-in Latin fonts; names in other scripts print as `?`.
- `session_status.test.sql` used to fail because the seed has no open session; it now creates its own (#15).
- Nothing here was exercised on a physical phone or tablet, and Playwright could not run (browsers not installed in this environment).
