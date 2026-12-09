const NEEDS_QUOTES = /[",\r\n]/u;
const FORMULA_START = /^[=+\-@\t\r]/u;

/** A cell a spreadsheet will read as text, never as a formula. */
const cell = (value: string) => {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

export const toCsv = (
  header: readonly string[],
  rows: readonly (readonly string[])[]
) =>
  [header, ...rows].map((line) => `${line.map(cell).join(",")}\r\n`).join("");

const REVOKE_DELAY_MS = 10_000;

export const downloadCsv = (filename: string, csv: string) => {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
};
