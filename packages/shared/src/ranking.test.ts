import { describe, expect, test } from "bun:test";

import {
  average,
  countsInRanking,
  maxPossible,
  rankAthletes,
  roundAverage,
} from "./ranking";

const entry = (
  name: string,
  total: number,
  tens = 0,
  xs = 0,
  ranked = true
) => ({
  name,
  ranked,
  tens,
  total,
  xs,
});

const order = (
  rows: ReturnType<typeof rankAthletes<ReturnType<typeof entry>>>
) => rows.map((row) => `${row.name}:${row.rank ?? "-"}`);

describe("rankAthletes", () => {
  test("orders by total score first", () => {
    expect(order(rankAthletes([entry("b", 600), entry("a", 650)]))).toEqual([
      "a:1",
      "b:2",
    ]);
  });

  test("breaks a tie on total with the 10+X count", () => {
    expect(
      order(rankAthletes([entry("a", 600, 20), entry("b", 600, 25)]))
    ).toEqual(["b:1", "a:2"]);
  });

  test("then with the X count", () => {
    expect(
      order(rankAthletes([entry("a", 600, 20, 5), entry("b", 600, 20, 8)]))
    ).toEqual(["b:1", "a:2"]);
  });

  test("a full tie shares a rank and the next rank is skipped", () => {
    expect(
      order(
        rankAthletes([
          entry("a", 600, 20, 5),
          entry("b", 600, 20, 5),
          entry("c", 590),
        ])
      )
    ).toEqual(["a:1", "b:1", "c:3"]);
  });

  test("athletes who are not ranked go last without a rank", () => {
    expect(
      order(rankAthletes([entry("w", 700, 0, 0, false), entry("a", 500)]))
    ).toEqual(["a:1", "w:-"]);
  });

  test("an empty list gives an empty ranking", () => {
    expect(rankAthletes([])).toEqual([]);
  });
});

describe("scores", () => {
  test("the most an athlete can score is arrows times rounds times 10", () => {
    expect(maxPossible(6, 5)).toBe(300);
  });

  test("an average arrow is shown to two decimals", () => {
    expect(average(242, 30)).toBe(8.07);
    expect(average(0, 0)).toBe(0);
  });
});

describe("round average", () => {
  test("is the running total over the completed rounds", () => {
    expect(roundAverage(223, 4)).toBe(55.75);
  });

  test("is zero before any round is complete", () => {
    expect(roundAverage(19, 0)).toBe(0);
  });
});

test("a round-wise end ranks only once submitted (§7.3)", () => {
  expect(
    countsInRanking({
      endSubmitted: false,
      entryMode: "round_wise",
      status: "in_progress",
    })
  ).toBe(false);
  expect(
    countsInRanking({
      endSubmitted: true,
      entryMode: "round_wise",
      status: "in_progress",
    })
  ).toBe(true);
});

test("a session-wise session ranks only once completed", () => {
  expect(
    countsInRanking({
      endSubmitted: false,
      entryMode: "session_wise",
      status: "in_progress",
    })
  ).toBe(false);
  expect(
    countsInRanking({
      endSubmitted: false,
      entryMode: "session_wise",
      status: "completed",
    })
  ).toBe(true);
});

test("a session with no entry mode counts everything shot", () => {
  expect(
    countsInRanking({
      endSubmitted: false,
      entryMode: null,
      status: "in_progress",
    })
  ).toBe(true);
});
