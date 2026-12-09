export interface CorrectableArrow {
  id: string;
  label: string;
  lowestScore: number;
  value: string;
}

/** The part of a round card a correction request reads. */
interface CardArrows {
  ends: ReadonlyMap<
    number,
    { arrows: readonly { arrow_no: number; id: string; value: string }[] }
  >;
  lowestScore: number;
  round: { round_no: number };
}

const byNumber = <TItem extends { arrow_no: number }>(
  items: readonly TItem[]
) =>
  // oxlint-disable-next-line unicorn/no-array-sort -- toSorted() is unimplemented on the Hermes engine SSAIT_Scorekeeper runs on
  [...items].sort((itemA, itemB) => itemA.arrow_no - itemB.arrow_no);

/** Every arrow of a submitted session, named by where it was shot. */
export const correctableArrows = (
  cards: readonly CardArrows[]
): CorrectableArrow[] =>
  cards.flatMap((card) =>
    [...card.ends.entries()]
      // oxlint-disable-next-line unicorn/no-array-sort -- toSorted() is unimplemented on the Hermes engine SSAIT_Scorekeeper runs on
      .sort(([endA], [endB]) => endA - endB)
      .flatMap(([endNo, { arrows }]) =>
        byNumber(arrows).map((arrow) => ({
          id: arrow.id,
          label: `${cards.length > 1 ? `Block ${card.round.round_no} · ` : ""}Round ${endNo} · arrow ${arrow.arrow_no}`,
          lowestScore: card.lowestScore,
          value: arrow.value,
        }))
      )
  );
