/// <reference types="bun" />

import { expect, test } from "bun:test";

import { placeLabel, requestRowsSchema, toRequests } from "./correction-rows";

const row = {
  arrow: {
    arrow_no: 2,
    end: { end_no: 3, round: { round_no: 1 } },
    value: "9",
  },
  created_at: "2026-12-09T07:30:00+00:00",
  decision_note: null,
  id: "5f8a0c7e-6b1d-4c8e-9a52-0d1e2f3a4b5c",
  proposed_value: "10",
  reason: "Keyed the wrong ring",
  requester: { full_name: "Coach A" },
  session: {
    athlete: { full_name: "Asha Rao" },
    session_date: "2026-12-09",
  },
  status: "pending",
};

test("a request reads as where, who and what changes", () => {
  const [request] = toRequests(requestRowsSchema.parse([row]));
  expect(request).toMatchObject({
    athleteName: "Asha Rao",
    coachName: "Coach A",
    currentValue: "9",
    place: "Round 3 · arrow 2",
    proposedValue: "10",
    status: "pending",
  });
});

test("the place names the block only when there is more than one", () => {
  expect(placeLabel({ arrowNo: 1, blockNo: 2, endNo: 1 })).toBe(
    "Block 2 · Round 1 · arrow 1"
  );
});

test("a row the database should never send is refused", () => {
  expect(() =>
    requestRowsSchema.parse([{ ...row, status: "maybe" }])
  ).toThrow();
});
