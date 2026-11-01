import { RoundTabs } from "./round-tabs";
import { ScoreGrid } from "./score-grid";
import { endsThatFit } from "./scoring-screen-helpers";
import { StatsStrip } from "./stats-strip";
import type { RoundCard } from "./use-scorecard";

/** Scorecard rows take a break while the full-size target is open. */
export const ScorecardSummary = ({
  athleteTabs,
  cards,
  expanded,
  height,
  onSelectEnd,
  onSelectRound,
  roundIndex,
  targetEndNo,
}: {
  athleteTabs: boolean;
  cards: RoundCard[];
  expanded: boolean;
  height: number;
  onSelectEnd: (endNo: number) => void;
  onSelectRound: (index: number) => void;
  roundIndex: number;
  targetEndNo: number | null;
}) => {
  if (expanded) {
    return null;
  }

  return (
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
        windowSize={endsThatFit(height, {
          athleteTabs,
          roundTabs: cards.length > 1,
        })}
      />
    </>
  );
};
