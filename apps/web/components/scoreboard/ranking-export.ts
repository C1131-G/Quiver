import { average } from "@workspace/shared/ranking";

import { toCsv, downloadCsv } from "@/lib/export/csv";
import type { SheetSpec } from "@/lib/export/workbook";
import { downloadWorkbook } from "@/lib/export/workbook";
import { createPdf, downloadPdf, PDF_TITLE_SIZE } from "@/lib/reports/pdf";

import type { BoardCategory } from "./board";

export const RANKING_HEADER = [
  "Category",
  "Rank",
  "Athlete",
  "Total",
  "10+X",
  "X",
  "Arrows",
  "Average",
];

const TWO_DECIMALS = 2;
const COLUMN_WIDTH = 66;

/** One line per athlete, in ranking order, with the tie-break columns. */
export const rankingLines = (board: readonly BoardCategory[]) =>
  board.flatMap((category) =>
    category.rows.map((row) => [
      category.category,
      row.rank === undefined ? "" : String(row.rank),
      row.name,
      String(row.total),
      String(row.tens),
      String(row.xs),
      String(row.arrows),
      average(row.total, row.arrows).toFixed(TWO_DECIMALS),
    ])
  );

export const exportRankingCsv = (
  title: string,
  board: readonly BoardCategory[]
) => downloadCsv(title, toCsv(RANKING_HEADER, rankingLines(board)));

export const exportRankingPdf = async (
  title: string,
  board: readonly BoardCategory[]
) => {
  const pdf = await createPdf();
  pdf.line(title, { bold: true, size: PDF_TITLE_SIZE });
  pdf.line("Ranked by total, then 10+X, then X. Equal scores share a rank.");
  pdf.skip();
  pdf.row(RANKING_HEADER, COLUMN_WIDTH, true);
  for (const line of rankingLines(board)) {
    pdf.row(line, COLUMN_WIDTH);
  }
  downloadPdf(title, await pdf.save());
};

export const exportRankingExcel = (
  title: string,
  board: readonly BoardCategory[]
) => {
  const lines = rankingLines(board);
  const sheet: SheetSpec<string[]> = {
    columns: RANKING_HEADER.map((header, index) => ({
      header,
      value: (line: string[]) => line[index] ?? "",
    })),
    name: "Ranking",
    rows: lines,
  };
  return downloadWorkbook(title, [sheet]);
};
