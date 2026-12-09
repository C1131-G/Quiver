/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { CoachNote } from "./use-notes";
import { filterNotes } from "./use-notes";

const note = (id: string, athlete: string, text: string): CoachNote => ({
  athlete: { full_name: athlete },
  id,
  notes: text,
  scorer: { full_name: "Coach Mehta" },
  session_date: "2026-12-09",
  title: null,
});

const notes = [
  note("1", "Asha Rao", "Windy afternoon"),
  note("2", "Ravi", "New sight"),
];

test("an empty search keeps every note", () => {
  expect(filterNotes(notes, "  ")).toHaveLength(2);
});

test("searches the athlete, the coach and the note text", () => {
  expect(filterNotes(notes, "asha").map((row) => row.id)).toEqual(["1"]);
  expect(filterNotes(notes, "sight").map((row) => row.id)).toEqual(["2"]);
  expect(filterNotes(notes, "mehta")).toHaveLength(2);
});
