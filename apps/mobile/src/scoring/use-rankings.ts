import { coalesce, eq, isNull, useLiveQuery } from "@tanstack/react-db";
import { useQuery } from "@tanstack/react-query";
import { countsInRanking } from "@workspace/shared/ranking";
import { useMemo } from "react";

import { useScorerDb } from "@/db/scorer-db-context";
import { supabase } from "@/lib/supabase";

import { buildRankings } from "./rankings";

const EMPTY: never[] = [];

/** Totals for every athlete in the coach's plans; empty while offline. */
const useRemoteStandings = () =>
  useQuery({
    queryFn: async () => {
      if (!supabase) {
        return [];
      }
      const { data, error } = await supabase.rpc("template_standings");
      if (error) {
        throw error;
      }
      return data.map((row) => ({
        arrows: row.arrows,
        athleteName: row.athlete_name,
        sessionId: row.session_id,
        tens: row.ten_plus_x_count,
        total: row.total_points,
        xs: row.x_count,
      }));
    },
    queryKey: ["template-standings"],
    refetchInterval: 30_000,
    retry: false,
  });

/** Rankings of the sessions on this phone, live as scores are entered. */
export const useRankings = () => {
  const { db } = useScorerDb();
  const { data: remote } = useRemoteStandings();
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
          entryMode: session.entry_mode,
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
    const sessionById = new Map(
      (sessions ?? EMPTY).map((session) => [session.id, session])
    );
    const endInfo = new Map(
      (ends ?? EMPTY).flatMap((end) => {
        const sessionId = sessionOfRound.get(end.round_id);
        return sessionId
          ? [
              [
                end.id,
                { sessionId, submitted: Boolean(end.submitted_at) },
              ] as const,
            ]
          : [];
      })
    );
    // Only submitted rounds (or completed sessions) count in the ranking.
    const shot = (arrows ?? EMPTY).flatMap((arrow) => {
      const info = endInfo.get(arrow.end_id);
      const session = info ? sessionById.get(info.sessionId) : undefined;
      return info &&
        session &&
        countsInRanking({
          endSubmitted: info.submitted,
          entryMode: session.entryMode,
          status: session.status,
        })
        ? [{ sessionId: info.sessionId, value: arrow.value }]
        : [];
    });
    const named = (sessions ?? EMPTY).map((session) => ({
      athleteName: session.athleteName ?? "Athlete",
      id: session.id,
      status: session.status,
    }));
    return buildRankings(named, shot, remote ?? EMPTY);
  }, [arrows, ends, remote, rounds, sessions]);
};
