import { View } from "react-native";

import type { CloseSessionProps } from "./close-session-buttons";
import { CloseSessionButtons } from "./close-session-buttons";
import type { EditBarProps } from "./edit-bar";
import { EditBar } from "./edit-bar";
import { useEntryMode } from "./entry-mode-toggle";
import { Keypad } from "./keypad";
import { TargetFace } from "./target-face";
import type { StoredTargetImpact, TargetImpact } from "./target-geometry";

/**
 * Everything below the scorecard: the keypad or the target while arrows are
 * left, the edit buttons, and Submit once every arrow is in. It takes the
 * height that is left, so the keys and target size to fit the phone.
 */
export const EntryArea = ({
  allShot,
  arrowsPerEnd,
  canScore,
  close,
  currentEndNo,
  edit,
  faceDiameterCm,
  faceName,
  lowestScore,
  shot,
  targetMarks,
  onMove,
  onScore,
}: {
  allShot: boolean;
  arrowsPerEnd: number;
  canScore: boolean;
  close: CloseSessionProps;
  currentEndNo: number;
  edit: EditBarProps;
  faceDiameterCm: number;
  faceName: string;
  lowestScore: number;
  onMove: (
    arrowId: string,
    value: string,
    impact: TargetImpact
  ) => void | Promise<void>;
  onScore: (value: string, impact?: TargetImpact) => void;
  shot: number;
  targetMarks: readonly StoredTargetImpact[];
}) => {
  const entryMode = useEntryMode();
  let entry: React.ReactNode = null;
  if (canScore) {
    entry =
      entryMode === "target" ? (
        <TargetFace
          arrowsPerEnd={arrowsPerEnd}
          currentEndNo={currentEndNo}
          disabled={false}
          faceDiameterCm={faceDiameterCm}
          faceName={faceName}
          lowestScore={lowestScore}
          marks={targetMarks}
          onMove={onMove}
          onScore={onScore}
          shot={shot}
        />
      ) : (
        <Keypad disabled={false} lowestScore={lowestScore} onScore={onScore} />
      );
  }
  return (
    <View className="flex-1 justify-end gap-2">
      {entry}
      <EditBar {...edit} />
      {allShot ? <CloseSessionButtons {...close} /> : null}
    </View>
  );
};
