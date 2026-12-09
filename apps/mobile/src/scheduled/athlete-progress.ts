import { pointsOf } from "@workspace/shared/arrows";

import type { SessionTemplate } from "@/db/rows";

export interface AthleteProgress {
  arrowsShot: number;
  currentRound: number;
  plannedArrows: number;
  total: number;
}

/**
 * Where each started athlete stands on a scheduled session: the round they
 * are shooting, their running total and arrows shot against the plan
 * (coach spec §8.3). Athletes with no session are left out.
 */
export const progressByAthlete = (
  template: Pick<SessionTemplate, "rounds" | "session_count">,
  arrows: readonly { athlete_id: string; round_no: number; value: string }[]
) => {
  const plannedArrows =
    (template.session_count ?? 1) *
    template.rounds.reduce(
      (sum, round) => sum + round.arrows_per_end * round.planned_ends,
      0
    );
  const progress = new Map<string, AthleteProgress>();
  for (const arrow of arrows) {
    const current = progress.get(arrow.athlete_id) ?? {
      arrowsShot: 0,
      currentRound: 1,
      plannedArrows,
      total: 0,
    };
    progress.set(arrow.athlete_id, {
      ...current,
      arrowsShot: current.arrowsShot + 1,
      currentRound: Math.max(current.currentRound, arrow.round_no),
      total: current.total + pointsOf(arrow.value),
    });
  }
  return progress;
};
