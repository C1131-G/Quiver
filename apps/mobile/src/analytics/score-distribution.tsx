import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Text } from "@/components/ui/text";

const SCORE_ORDER = [
  "X",
  "10",
  "9",
  "8",
  "7",
  "6",
  "5",
  "4",
  "3",
  "2",
  "1",
  "M",
] as const;
const SCORE_COLORS: Record<(typeof SCORE_ORDER)[number], string> = {
  "1": "#f8fafc",
  "10": "#facc15",
  "2": "#f8fafc",
  "3": "#f8fafc",
  "4": "#27272a",
  "5": "#27272a",
  "6": "#38bdf8",
  "7": "#38bdf8",
  "8": "#ef4444",
  "9": "#ef4444",
  M: "#94a3b8",
  X: "#facc15",
};
const SCORE_DOT_CLASSES: Record<(typeof SCORE_ORDER)[number], string> = {
  "1": "bg-slate-50",
  "10": "bg-yellow-400",
  "2": "bg-slate-50",
  "3": "bg-slate-50",
  "4": "bg-zinc-800",
  "5": "bg-zinc-800",
  "6": "bg-sky-400",
  "7": "bg-sky-400",
  "8": "bg-red-500",
  "9": "bg-red-500",
  M: "bg-slate-400",
  X: "bg-yellow-400",
};
const CHART_SIZE = 124;
const CHART_CENTER = CHART_SIZE / 2;
const CHART_RADIUS = 46;
const CHART_STROKE = 18;
const CIRCUMFERENCE = 2 * Math.PI * CHART_RADIUS;

interface ScoreSlice {
  color: string;
  count: number;
  dash: number;
  offset: number;
  value: (typeof SCORE_ORDER)[number];
}

const slicesFor = (
  shot: number,
  values: ReadonlyMap<string, number>
): ScoreSlice[] => {
  const slices: ScoreSlice[] = [];
  let offset = 0;
  for (const value of SCORE_ORDER) {
    const count = values.get(value) ?? 0;
    if (count === 0) {
      continue;
    }
    const dash = (count / shot) * CIRCUMFERENCE;
    slices.push({ color: SCORE_COLORS[value], count, dash, offset, value });
    offset += dash;
  }
  return slices;
};

/** Ring distribution for an individual session, revealed after two full rounds. */
export const ScoreDistribution = ({
  scoredRounds,
  shot,
  values,
}: {
  scoredRounds: number;
  shot: number;
  values: ReadonlyMap<string, number>;
}) => {
  if (scoredRounds < 2 || shot === 0) {
    return (
      <Text variant="muted">
        Score distribution appears after two completed rounds.
      </Text>
    );
  }

  const slices = slicesFor(shot, values);

  return (
    <View className="flex-row items-center gap-4">
      <Svg
        accessibilityLabel={`Score distribution across ${shot} arrows`}
        accessible
        height={CHART_SIZE}
        viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}
        width={CHART_SIZE}
      >
        <Circle
          cx={CHART_CENTER}
          cy={CHART_CENTER}
          fill="none"
          r={CHART_RADIUS}
          stroke="#334155"
          strokeWidth={CHART_STROKE}
        />
        {slices.map((slice) => (
          <Circle
            key={slice.value}
            cx={CHART_CENTER}
            cy={CHART_CENTER}
            fill="none"
            r={CHART_RADIUS}
            rotation={-90}
            origin={`${CHART_CENTER}, ${CHART_CENTER}`}
            stroke={slice.color}
            strokeDasharray={`${slice.dash} ${CIRCUMFERENCE - slice.dash}`}
            strokeDashoffset={-slice.offset}
            strokeWidth={CHART_STROKE}
          />
        ))}
      </Svg>
      <View className="flex-1 flex-row flex-wrap gap-x-3 gap-y-2">
        {slices.map((slice) => (
          <View
            className="min-w-12 flex-row items-center gap-1.5"
            key={slice.value}
          >
            <View
              className={`size-2.5 rounded-full ${SCORE_DOT_CLASSES[slice.value]}`}
            />
            <Text variant="small">{slice.value}</Text>
            <Text variant="muted">{slice.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};
