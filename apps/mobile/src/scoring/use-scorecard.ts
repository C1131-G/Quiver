import { eq, useLiveQuery } from "@tanstack/react-db";
import type {
  ArrowOrder,
  RoundScore,
  ScoredEnd,
} from "@workspace/shared/scorecard";
import { nextEndToScore, scoreRound } from "@workspace/shared/scorecard";
import { useMemo } from "react";

import type { Arrow, End, Round } from "@/db/rows";
import { useScorerDb } from "@/db/scorer-db-context";

export interface RoundCard {
  distanceMeters: number | null;
  ends: Map<number, { arrows: Arrow[]; end: End }>;
  faceDiameterCm: number;
  faceName: string;
  lowestScore: number;
  nextEndNo: number | null;
  round: Round;
  score: RoundScore;
}

const EMPTY: never[] = [];

/** Arrows scored so far and planned, across every round of the session. */
export const arrowProgress = (cards: readonly RoundCard[]) => ({
  planned: cards.reduce(
    (sum, card) => sum + card.round.planned_ends * card.round.arrows_per_end,
    0
  ),
  shot: cards.reduce((sum, card) => sum + card.score.shot, 0),
});

/** Arrows grouped under their end, per round, as the scorecard needs them. */
const groupByRound = (ends: readonly End[], arrows: readonly Arrow[]) => {
  const arrowsByEnd = new Map<string, Arrow[]>();
  for (const arrow of arrows) {
    const list = arrowsByEnd.get(arrow.end_id) ?? [];
    list.push(arrow);
    arrowsByEnd.set(arrow.end_id, list);
  }
  const byRound = new Map<string, Map<number, { arrows: Arrow[]; end: End }>>();
  for (const end of ends) {
    const roundEnds = byRound.get(end.round_id) ?? new Map();
    roundEnds.set(end.end_no, { arrows: arrowsByEnd.get(end.id) ?? [], end });
    byRound.set(end.round_id, roundEnds);
  }
  return byRound;
};

const toScoredEnds = (
  ends: Map<number, { arrows: Arrow[]; end: End }>
): ScoredEnd[] =>
  [...ends.values()].map(({ arrows, end }) => ({
    arrows: arrows.map((arrow) => ({
      arrowNo: arrow.arrow_no,
      value: arrow.value,
    })),
    endNo: end.end_no,
  }));

/**
 * Everything the scoring screen shows for one session, straight from the
 * phone's database: the session, its athlete, and each round scored with
 * the session total carried from round to round.
 */
export const useScorecard = (sessionId: string) => {
  const { db } = useScorerDb();

  const { data: header } = useLiveQuery({
    query: (query) =>
      query
        .from({ session: db.sessions })
        .leftJoin({ athlete: db.athletes }, ({ athlete, session }) =>
          eq(athlete.id, session.athlete_id)
        )
        .leftJoin({ template: db.sessionTemplates }, ({ session, template }) =>
          eq(template.id, session.template_id)
        )
        .where(({ session }) => eq(session.id, sessionId))
        .select(({ athlete, session, template }) => ({
          arrowOrder: template?.arrow_order,
          athleteId: session.athlete_id,
          athleteName: athlete?.full_name,
          id: session.id,
          positions: template?.athlete_positions,
          sessionDate: session.session_date,
          status: session.status,
          title: session.title,
        }))
        .findOne(),
    queryKey: ["scorecard", "session", sessionId],
  });

  const { data: rounds } = useLiveQuery({
    query: (query) =>
      query
        .from({ round: db.rounds })
        .where(({ round }) => eq(round.session_id, sessionId))
        .orderBy(({ round }) => round.round_no, "asc"),
    queryKey: ["scorecard", "rounds", sessionId],
  });

  const { data: ends } = useLiveQuery({
    query: (query) =>
      query
        .from({ end: db.ends })
        .innerJoin({ round: db.rounds }, ({ end, round }) =>
          eq(end.round_id, round.id)
        )
        .where(({ round }) => eq(round.session_id, sessionId))
        .select(({ end }) => ({ ...end })),
    queryKey: ["scorecard", "ends", sessionId],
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
        .where(({ round }) => eq(round.session_id, sessionId))
        .select(({ arrow }) => ({ ...arrow })),
    queryKey: ["scorecard", "arrows", sessionId],
  });

  const { data: distances } = useLiveQuery({
    query: (query) => query.from({ distance: db.distances }),
    queryKey: ["lookups", "distances"],
  });
  const { data: faces } = useLiveQuery({
    query: (query) => query.from({ face: db.targetFaces }),
    queryKey: ["lookups", "target-faces"],
  });

  // A plan can keep the arrows in the order they were shot (spec §6.2).
  const arrowOrder: ArrowOrder =
    header?.arrowOrder === "as_entered" ? "as_entered" : "sorted";

  const cards = useMemo(() => {
    const byRound = groupByRound(ends ?? EMPTY, arrows ?? EMPTY);
    const meters = new Map(
      (distances ?? EMPTY).map((distance) => [distance.id, distance.meters])
    );
    const faceById = new Map((faces ?? EMPTY).map((face) => [face.id, face]));
    const result: RoundCard[] = [];
    let totalBefore = 0;
    for (const round of rounds ?? EMPTY) {
      const roundEnds = byRound.get(round.id) ?? new Map();
      const plan = {
        arrowOrder,
        arrowsPerEnd: round.arrows_per_end,
        plannedEnds: round.planned_ends,
      };
      const scored = toScoredEnds(roundEnds);
      const score = scoreRound(plan, scored, totalBefore);
      totalBefore = score.total;
      const face = faceById.get(round.target_face_id);
      result.push({
        distanceMeters: meters.get(round.distance_id) ?? null,
        ends: roundEnds,
        faceDiameterCm: face?.diameter_cm ?? 40,
        faceName: face?.name ?? "",
        lowestScore: face?.lowest_score ?? 1,
        nextEndNo: nextEndToScore(plan, scored),
        round,
        score,
      });
    }
    return result;
  }, [arrowOrder, arrows, distances, ends, faces, rounds]);

  const session = header
    ? {
        ...header,
        position: header.positions?.[header.athleteId],
      }
    : header;
  return { cards, session };
};
