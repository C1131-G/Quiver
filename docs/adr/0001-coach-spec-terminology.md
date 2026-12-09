# 0001 – Coach specification terminology

Status: accepted (epic #1)

The SSAIT Coach App specification v1.1 uses different words from the code. The code keeps its names; user-facing text uses the constants in `packages/shared/src/terms.ts`.

| Spec | Code | Note |
| --- | --- | --- |
| Coach | `scorer` role (`app_metadata.role`) | No new role. Athlete role is out of scope. |
| Coach App | SSAIT_Scorekeeper | Never write "Coach App" in UI text. |
| Round (6 arrows) | `ends` | Spec Round = one end. |
| Session (multi-athlete) | `session_templates` + one `sessions` row per athlete |  |
| Round-wise / Session-wise | submission mode on the template | Not the Keypad/Target input toggle. |

No schema or role renames.
