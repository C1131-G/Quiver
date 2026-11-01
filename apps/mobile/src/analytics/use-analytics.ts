import { and, coalesce, eq, isNull, useLiveQuery } from "@tanstack/react-db";
import { useMemo } from "react";

import type { Athlete, Round, Session } from "@/db/rows";
import { useScorerDb } from "@/db/scorer-db-context";

export interface SessionPerformance {
  athleteName: string;
  average: number;
  date: string;
  id: string;
  points: number;
  rounds: number;
  scoredRounds: number;
  shot: number;
  title: string | null;
  values: Map<string, number>;
}

interface SessionArrow {
  roundId: string;
  sessionId: string;
  value: string;
}

const EMPTY: never[] = [];

const pointsFor = (value: string) => {
  if (value === "X") {
    return 10;
  }
  return value === "M" ? 0 : Number(value);
};

const performanceFor = (
  sessions: readonly Session[],
  athletes: readonly Athlete[],
  rounds: readonly Round[],
  arrows: readonly SessionArrow[]
): SessionPerformance[] => {
  const athleteNames = new Map(
    athletes.map((athlete) => [athlete.id, athlete.full_name])
  );
  const roundsBySession = new Map<string, Round[]>();
  const arrowCountsByRound = new Map<string, number>();
  const pointsBySession = new Map<string, number>();
  const valuesBySession = new Map<string, Map<string, number>>();

  for (const round of rounds) {
    const sessionRounds = roundsBySession.get(round.session_id) ?? [];
    sessionRounds.push(round);
    roundsBySession.set(round.session_id, sessionRounds);
  }

  for (const { roundId, sessionId, value } of arrows) {
    arrowCountsByRound.set(roundId, (arrowCountsByRound.get(roundId) ?? 0) + 1);
    pointsBySession.set(
      sessionId,
      (pointsBySession.get(sessionId) ?? 0) + pointsFor(value)
    );
    const distribution = valuesBySession.get(sessionId) ?? new Map();
    distribution.set(value, (distribution.get(value) ?? 0) + 1);
    valuesBySession.set(sessionId, distribution);
  }

  const results: SessionPerformance[] = [];
  for (const session of sessions) {
    if (session.status !== "completed") {
      continue;
    }
    const sessionRounds = roundsBySession.get(session.id) ?? [];
    let shot = 0;
    let scoredRounds = 0;
    for (const round of sessionRounds) {
      const roundArrowCount = arrowCountsByRound.get(round.id) ?? 0;
      shot += roundArrowCount;
      if (roundArrowCount >= round.planned_ends * round.arrows_per_end) {
        scoredRounds += 1;
      }
    }
    if (shot === 0) {
      continue;
    }
    const points = pointsBySession.get(session.id) ?? 0;
    results.push({
      athleteName: athleteNames.get(session.athlete_id) ?? "Unknown athlete",
      average: points / shot,
      date: session.session_date,
      id: session.id,
      points,
      rounds: sessionRounds.length,
      scoredRounds,
      shot,
      title: session.title,
      values: valuesBySession.get(session.id) ?? new Map(),
    });
  }
  // toSorted() is not implemented in the Hermes version used by SSAIT_Scorekeeper.
  // oxlint-disable-next-line unicorn/no-array-sort -- toSorted() is unimplemented on Hermes
  return [...results].sort((sessionA, sessionB) =>
    sessionB.date.localeCompare(sessionA.date)
  );
};

/** Offline performance based only on sessions and arrows stored on this phone. */
export const useAnalytics = () => {
  const { db } = useScorerDb();
  const { data: sessions } = useLiveQuery({
    query: (query) =>
      query
        .from({ session: db.sessions })
        .where(({ session }) =>
          and(
            eq(session.status, "completed"),
            isNull(coalesce(session.trashed_at, null))
          )
        ),
    queryKey: ["analytics", "sessions"],
  });
  const { data: athletes } = useLiveQuery({
    query: (query) => query.from({ athlete: db.athletes }),
    queryKey: ["analytics", "athletes"],
  });
  const { data: rounds } = useLiveQuery({
    query: (query) => query.from({ round: db.rounds }),
    queryKey: ["analytics", "rounds"],
  });
  const { data: arrows } = useLiveQuery({
    query: (query) =>
      query
        .from({ arrow: db.arrows })
        .innerJoin({ end: db.ends }, ({ arrow, end }) =>
          eq(arrow.end_id, end.id)
        )
        .innerJoin({ round: db.rounds }, ({ end, round }) =>
          eq(end.round_id, round.id)
        )
        .select(({ arrow, round }) => ({
          roundId: round.id,
          sessionId: round.session_id,
          value: arrow.value,
        })),
    queryKey: ["analytics", "arrows"],
  });

  const sessionsData = useMemo(
    () =>
      performanceFor(
        sessions ?? EMPTY,
        athletes ?? EMPTY,
        rounds ?? EMPTY,
        arrows ?? EMPTY
      ),
    [arrows, athletes, rounds, sessions]
  );
  const overall = useMemo(() => {
    const shot = sessionsData.reduce(
      (total, session) => total + session.shot,
      0
    );
    const points = sessionsData.reduce(
      (total, session) => total + session.points,
      0
    );
    return {
      average: shot === 0 ? 0 : points / shot,
      points,
      sessions: sessionsData.length,
      shot,
    };
  }, [sessionsData]);

  return { overall, sessions: sessionsData };
};
