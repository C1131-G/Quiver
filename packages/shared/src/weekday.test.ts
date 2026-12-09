import { expect, test } from "bun:test";

import { weekdayOf, withWeekday } from "./weekday";

test("a session date reads with its day name (§6.1)", () => {
  expect(withWeekday("2026-12-09")).toBe("Wed 2026-12-09");
  expect(withWeekday("2026-10-03")).toBe("Sat 2026-10-03");
});

test("the day does not shift with the viewer's time zone", () => {
  expect(withWeekday("2026-01-01")).toBe("Thu 2026-01-01");
});

test("a date that is not a calendar date is left as it is", () => {
  expect(withWeekday("")).toBe("");
  expect(withWeekday("2026-13-40")).toBe("2026-13-40");
});

test("the day name alone, for a date field's label", () => {
  expect(weekdayOf("2026-12-09")).toBe("Wed");
  expect(weekdayOf("")).toBe("");
});
