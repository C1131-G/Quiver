import { pointsOf } from "@workspace/shared/arrows";
import { average, rankAthletes } from "@workspace/shared/ranking";

interface RankedSession {
  athleteName: string;
  id: string;
  status: string;
}

interface ShotArrow {
  sessionId: string;
  value: string;
}

/**
 * The live ranking of the sessions on this phone (coach spec §8.6): total,
 * then 10+X, then X. Cancelled sessions count nowhere; withdrawn athletes and
 * sessions with no arrows yet are listed last without a rank.
 */
/** Another coach's athlete, known only by totals from the server. */
export interface RemoteStanding {
  arrows: number;
  athleteName: string;
  sessionId: string;
  tens: number;
  total: number;
  xs: number;
}

export const buildRankings = (
  sessions: readonly RankedSession[],
  arrows: readonly ShotArrow[],
  remote: readonly RemoteStanding[] = []
) => {
  const totals = new Map<
    string,
    { arrows: number; tens: number; total: number; xs: number }
  >();
  for (const arrow of arrows) {
    const entry = totals.get(arrow.sessionId) ?? {
      arrows: 0,
      tens: 0,
      total: 0,
      xs: 0,
    };
    entry.arrows += 1;
    entry.total += pointsOf(arrow.value);
    entry.tens += arrow.value === "X" || arrow.value === "10" ? 1 : 0;
    entry.xs += arrow.value === "X" ? 1 : 0;
    totals.set(arrow.sessionId, entry);
  }
  const entries = sessions.flatMap((session) => {
    if (session.status === "cancelled") {
      return [];
    }
    const score = totals.get(session.id) ?? {
      arrows: 0,
      tens: 0,
      total: 0,
      xs: 0,
    };
    return [
      {
        ...score,
        athleteName: session.athleteName,
        average: average(score.total, score.arrows),
        id: session.id,
        name: session.athleteName,
        ranked: session.status !== "withdrawn" && score.arrows > 0,
        status: session.status,
      },
    ];
  });
  // This phone's own copy is the freshest, so the server only fills in
  // athletes the phone does not hold.
  const local = new Set(sessions.map((session) => session.id));
  const others = remote.flatMap((standing) =>
    local.has(standing.sessionId)
      ? []
      : [
          {
            arrows: standing.arrows,
            athleteName: standing.athleteName,
            average: average(standing.total, standing.arrows),
            id: standing.sessionId,
            name: standing.athleteName,
            ranked: standing.arrows > 0,
            status: "in_progress",
            tens: standing.tens,
            total: standing.total,
            xs: standing.xs,
          },
        ]
  );
  return rankAthletes([...entries, ...others]);
};
