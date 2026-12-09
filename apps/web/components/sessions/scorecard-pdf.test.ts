/// <reference types="bun" />

import { expect, test } from "bun:test";
import { inflateSync } from "node:zlib";

import type { ScorecardInput } from "./scorecard-pdf";
import { buildScorecardPdf } from "./scorecard-pdf";

const input: ScorecardInput = {
  athleteName: "Asha Rao",
  coachName: "Coach Mehta",
  dateLabel: "9 Dec 2026",
  notes: "Windy afternoon",
  rounds: [
    {
      ends: [
        {
          endNo: 1,
          running: 59,
          total: 59,
          values: ["10", "10", "10", "10", "10", "9"],
        },
        {
          endNo: 2,
          running: 115,
          total: 56,
          values: ["10", "10", "9", "9", "9", "9"],
        },
      ],
      label: "Round 1 · 70 m",
    },
  ],
  title: "Morning session",
  total: 115,
};

/** pdf-lib compresses page content and writes standard-font text as hex. */
const hex = (text: string) =>
  [...text]
    .map((char) => (char.codePointAt(0) ?? 0).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

const STREAM = /stream\r?\n(?<body>[\s\S]*?)\r?\nendstream/gu;

/** Everything the page content streams say, inflated. */
const contentOf = (bytes: Uint8Array) => {
  const raw = Buffer.from(bytes).toString("latin1");
  const parts: string[] = [];
  for (const match of raw.matchAll(STREAM)) {
    try {
      parts.push(
        inflateSync(Buffer.from(match.groups?.body ?? "", "latin1")).toString(
          "latin1"
        )
      );
    } catch {
      // Not a compressed stream.
    }
  }
  return parts.join(" ");
};

test("the scorecard carries the athlete, the totals and both signature lines", async () => {
  const bytes = await buildScorecardPdf(input);
  expect(new TextDecoder("latin1").decode(bytes.slice(0, 5))).toBe("%PDF-");
  const text = contentOf(bytes);
  for (const expected of [
    "Asha Rao",
    "Coach Mehta",
    "Total: 115",
    "Coach signature",
    "Athlete signature",
    "Windy afternoon",
  ]) {
    expect(text).toContain(hex(expected));
  }
});
