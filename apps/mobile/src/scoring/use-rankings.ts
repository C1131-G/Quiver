import { coalesce, eq, isNull, useLiveQuery } from "@tanstack/react-db";
import { useMemo } from "react";

import { useScorerDb } from "@/db/scorer-db-context";

import { buildRankings } from "./rankings";

const EMPTY: never[] = [];

/** Rankings of the sessions on this phone, live as scores are entered. */
export const useRankings = () => {
  const { db } = useScorerDb();
  const { data: sessions } = useLiveQuery({
    query: (query) =>
      query
        .from({ session: db.sessions })
        .where(({ session }) => isNull(coalesce(session.trashed_at, null)))
        .leftJoin({ athlete: db.athletes }, ({ athlete, session }) =>
          eq(athlete.id, session.athlete_id)
        )
        .select(({ athlete, session }) => ({
          athleteName: athlete?.full_name ?? "Athlete",
          id: session.id,
          status: session.status,
        })),
    queryKey: ["rankings", "sessions"],
  });
  const { data: rounds } = useLiveQuery({
    query: (query) => query.from({ round: db.rounds }),
    queryKey: ["rankings", "rounds"],
  });
  const { data: ends } = useLiveQuery({
    query: (query) => query.from({ end: db.ends }),
    queryKey: ["rankings", "ends"],
  });
  const { data: arrows } = useLiveQuery({
    query: (query) => query.from({ arrow: db.arrows }),
    queryKey: ["rankings", "arrows"],
  });

  return useMemo(() => {
    const sessionOfRound = new Map(
      (rounds ?? EMPTY).map((round) => [round.id, round.session_id])
    );
    const sessionOfEnd = new Map(
      (ends ?? EMPTY).flatMap((end) => {
        const sessionId = sessionOfRound.get(end.round_id);
        return sessionId ? [[end.id, sessionId] as const] : [];
      })
    );
    const shot = (arrows ?? EMPTY).flatMap((arrow) => {
      const sessionId = sessionOfEnd.get(arrow.end_id);
      return sessionId ? [{ sessionId, value: arrow.value }] : [];
    });
    const named = (sessions ?? EMPTY).map((session) => ({
      athleteName: session.athleteName ?? "Athlete",
      id: session.id,
      status: session.status,
    }));
    return buildRankings(named, shot);
  }, [arrows, ends, rounds, sessions]);
};
