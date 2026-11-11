import { RoundTabs } from "./round-tabs";
import { ScoreGrid } from "./score-grid";
import { StatsStrip } from "./stats-strip";
import type { RoundCard } from "./use-scorecard";

/** The scorecard: totals, round tabs and the end being scored. */
export const ScorecardSummary = ({
  cards,
  onSelectEnd,
  onSelectRound,
  roundIndex,
  targetEndNo,
}: {
  cards: RoundCard[];
  onSelectEnd: (endNo: number) => void;
  onSelectRound: (index: number) => void;
  roundIndex: number;
  targetEndNo: number | null;
}) => (
  <>
    <StatsStrip cards={cards} />
    {cards.length > 1 ? (
      <RoundTabs
        cards={cards}
        onSelect={onSelectRound}
        selectedIndex={roundIndex}
      />
    ) : null}
    <ScoreGrid
      arrowsPerEnd={cards[roundIndex]?.round.arrows_per_end ?? 0}
      onSelectEnd={onSelectEnd}
      rows={cards[roundIndex]?.score.rows ?? []}
      targetEndNo={targetEndNo}
    />
  </>
);
