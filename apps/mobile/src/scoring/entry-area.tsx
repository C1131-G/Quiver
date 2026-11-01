import { View } from "react-native";

import type { CloseSessionProps } from "./close-session-buttons";
import { CloseSessionButtons } from "./close-session-buttons";
import type { EditBarProps } from "./edit-bar";
import { EditBar } from "./edit-bar";
import { useEntryMode } from "./entry-mode-toggle";
import { Keypad } from "./keypad";
import { TargetFace } from "./target-face";
import type { StoredTargetImpact, TargetImpact } from "./target-geometry";
import { TargetZoomToggle } from "./target-zoom-toggle";

/**
 * Everything below the scorecard: the keypad or the target while arrows are
 * left, the edit buttons, and Submit once every arrow is in. It takes the
 * height that is left, so the keys and target size to fit the phone.
 */
export const EntryArea = ({
  allShot,
  canScore,
  close,
  edit,
  faceDiameterCm,
  faceName,
  lowestScore,
  targetMarks,
  targetExpanded,
  onToggleTargetExpanded,
  onScore,
}: {
  allShot: boolean;
  canScore: boolean;
  close: CloseSessionProps;
  edit: EditBarProps;
  faceDiameterCm: number;
  faceName: string;
  lowestScore: number;
  onToggleTargetExpanded: () => void;
  onScore: (value: string, impact?: TargetImpact) => void;
  targetExpanded: boolean;
  targetMarks: readonly StoredTargetImpact[];
}) => {
  const entryMode = useEntryMode();
  let entry: React.ReactNode = null;
  if (canScore) {
    entry =
      entryMode === "target" ? (
        <View className="flex-1 gap-2">
          <View className="flex-row justify-end">
            <TargetZoomToggle
              expanded={targetExpanded}
              onPress={onToggleTargetExpanded}
            />
          </View>
          <TargetFace
            disabled={false}
            faceDiameterCm={faceDiameterCm}
            faceName={faceName}
            lowestScore={lowestScore}
            marks={targetMarks}
            onScore={onScore}
          />
        </View>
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
