"use client";

import { domMax, LazyMotion, useReducedMotion } from "motion/react";
import * as motionElements from "motion/react-m";
import { useEffect, useRef } from "react";

import { ArrowValue } from "@/components/sessions/arrow-value";
import { formatPercent } from "@/lib/format";

import type { BoardCategory, BoardRow } from "./board";

const FLASH_MS = 1200;

const STATUS_LABELS: Record<BoardRow["status"], string> = {
  completed: "Final",
  in_progress: "In progress",
  not_started: "Not started",
};

const COLUMNS = [
  "Rank",
  "Athlete",
  "Distance",
  "Latest end",
  "Arrows",
  "10+X",
  "X",
  "Score / max",
  "%",
  "Status",
];

const ScoreRow = ({ row }: { row: BoardRow }) => {
  const reducedMotion = useReducedMotion();
  const element = useRef<HTMLTableRowElement>(null);
  // Includes the arrow values so a miss, which adds no points, still flashes.
  const signature = `${row.total} ${row.arrows} ${row.status} ${row.latestEnd.join(",")}`;
  const shown = useRef(signature);

  useEffect(
    // oxlint-disable-next-line prefer-arrow-callback -- named for stack traces and the effects skill
    function flashChangedRow() {
      if (shown.current === signature) {
        return;
      }
      shown.current = signature;
      if (!reducedMotion) {
        element.current?.animate(
          [
            { backgroundColor: "var(--color-scoreboard-flash)" },
            { backgroundColor: "transparent" },
          ],
          FLASH_MS
        );
      }
    },
    [signature, reducedMotion]
  );

  return (
    <motionElements.tr
      className="border-border border-b tabular-nums"
      layout={reducedMotion ? false : "position"}
      ref={element}
    >
      <td className="p-3">{row.rank ?? "—"}</td>
      <th className="p-3 font-semibold" scope="row">
        {row.name}
      </th>
      <td className="p-3">{row.distance}</td>
      <td className="p-3">
        <span className="flex gap-1">
          {row.latestEnd.map((value, arrowIndex) => (
            <ArrowValue
              className="size-9 text-base"
              // oxlint-disable-next-line react/no-array-index-key -- an arrow is identified by its position in the end
              key={arrowIndex}
              value={value}
            />
          ))}
        </span>
      </td>
      <td className="p-3">
        {row.arrows} / {row.plannedArrows}
      </td>
      <td className="p-3">{row.tens}</td>
      <td className="p-3">{row.xs}</td>
      <td className="p-3 text-2xl font-bold">
        {row.total}
        <span className="text-muted-foreground text-lg font-normal">
          {" "}
          / {row.maxPoints}
        </span>
      </td>
      <td className="p-3">{formatPercent(row.total, row.maxPoints)}</td>
      <td className="p-3">{STATUS_LABELS[row.status]}</td>
    </motionElements.tr>
  );
};

export const ScoreboardTable = ({ category, rows }: BoardCategory) => (
  <section className="mb-10">
    <h2 className="mb-3 text-2xl font-semibold">{category}</h2>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-lg">
        <caption className="sr-only">{category} standings</caption>
        <thead>
          <tr className="border-border text-muted-foreground border-b">
            {COLUMNS.map((column) => (
              <th className="p-3 font-medium" key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <LazyMotion features={domMax} strict>
            {rows.map((row) => (
              <ScoreRow key={row.athleteId} row={row} />
            ))}
          </LazyMotion>
        </tbody>
      </table>
    </div>
  </section>
);
