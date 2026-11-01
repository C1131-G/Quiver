"use client";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/chart";
import type { ChartConfig } from "@workspace/ui/components/chart";
import { useMemo } from "react";
// The parent loads this module only when comparison results are visible.
// oxlint-disable-next-line react-doctor/prefer-dynamic-import
import { Cell, Pie, PieChart } from "recharts";
import type { TooltipValueType } from "recharts";

import { valuesForFace } from "@/components/sessions/arrow-values";

import type { Series } from "./series";
import type { DistributionRow } from "./use-compare";

const SCORE_COLORS = {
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
} satisfies Record<string, string>;

type ScoreLabel = number | string;

const formatDistributionTooltip = (
  count: TooltipValueType | undefined,
  score: ScoreLabel | undefined
) => (
  <span>
    {String(score)}: {String(count)} arrows
  </span>
);

/** A pie of ring scores for each athlete, backed by the accessible ring table. */
export const DistributionChart = ({
  lowestScore,
  rows,
  series,
}: {
  lowestScore: number;
  rows: DistributionRow[];
  series: Series[];
}) => {
  const config = useMemo(
    () =>
      Object.fromEntries(
        valuesForFace(lowestScore).map((value) => [value, { label: value }])
      ) satisfies ChartConfig,
    [lowestScore]
  );
  const distributionByAthlete = useMemo(() => {
    const counts = new Map<string, Map<string, number>>();
    for (const row of rows) {
      const athleteCounts = counts.get(row.athlete_id) ?? new Map();
      athleteCounts.set(row.value, row.arrows);
      counts.set(row.athlete_id, athleteCounts);
    }
    return counts;
  }, [rows]);
  const values = valuesForFace(lowestScore);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {series.map((athleteSeries) => {
        const counts = distributionByAthlete.get(athleteSeries.athleteId);
        const chartData = [];
        for (const value of values) {
          const arrows = counts?.get(value) ?? 0;
          if (arrows > 0) {
            chartData.push({
              arrows,
              fill: SCORE_COLORS[value] ?? "#94a3b8",
              value,
            });
          }
        }
        const arrowCount = chartData.reduce(
          (total, point) => total + point.arrows,
          0
        );
        return (
          <figure className="min-w-0" key={athleteSeries.key}>
            <figcaption className="mb-2 text-sm font-medium">
              {athleteSeries.name} · {arrowCount} arrows
            </figcaption>
            <ChartContainer
              aria-label={`Ring score distribution for ${athleteSeries.name}`}
              className="mx-auto aspect-auto h-60 w-full max-w-sm"
              config={config}
            >
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="arrows"
                  innerRadius={46}
                  nameKey="value"
                  outerRadius={78}
                  paddingAngle={1}
                  stroke="var(--background)"
                  strokeWidth={2}
                >
                  {chartData.map((point) => (
                    <Cell fill={point.fill} key={point.value} />
                  ))}
                </Pie>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={formatDistributionTooltip}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
              </PieChart>
            </ChartContainer>
          </figure>
        );
      })}
    </div>
  );
};
