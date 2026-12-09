/// <reference types="bun" />

import { expect, test } from "bun:test";

import { toCsv } from "./csv";

test("writes a header and one line per row", () => {
  expect(toCsv(["Name", "Score"], [["Asha", "690"]])).toBe(
    "Name,Score\r\nAsha,690\r\n"
  );
});

test("quotes commas, quotes and line breaks", () => {
  expect(toCsv(["Note"], [['He said "ok", twice\nthen left']])).toBe(
    'Note\r\n"He said ""ok"", twice\nthen left"\r\n'
  );
});

test("leaves an empty value empty", () => {
  expect(toCsv(["A", "B"], [["", "x"]])).toBe("A,B\r\n,x\r\n");
});

test("stops a spreadsheet running a formula typed into a field", () => {
  expect(toCsv(["Note"], [["=HYPERLINK(1)"]])).toBe(
    "Note\r\n'=HYPERLINK(1)\r\n"
  );
});
