import type { PDFFont, PDFPage } from "pdf-lib";

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 40;
const LINE_HEIGHT = 16;
const TITLE_SIZE = 16;
const TEXT_SIZE = 10;
const LATIN1_LIMIT = 0xff;

/**
 * The built-in PDF fonts only cover Latin text, so anything else prints as
 * "?" rather than failing the whole export. Embedding a Unicode font would
 * lift this; names in other scripts are the case to watch.
 */
const printable = (text: string) =>
  [...text]
    .map((char) => ((char.codePointAt(0) ?? 0) <= LATIN1_LIMIT ? char : "?"))
    .join("");

export interface PdfWriter {
  line: (text: string, options?: { bold?: boolean; size?: number }) => void;
  /** A row of cells at fixed column offsets from the left margin. */
  row: (cells: readonly string[], columnWidth: number, bold?: boolean) => void;
  signatureLine: (label: string) => void;
  skip: (lines?: number) => void;
  save: () => Promise<Uint8Array>;
}

export const createPdf = async (): Promise<PdfWriter> => {
  // Loaded here, not at the top, so the ~400 KB library only downloads when
  // someone exports a PDF.
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const black = rgb(0, 0, 0);
  const doc = await PDFDocument.create();
  const [regular, bold]: PDFFont[] = await Promise.all([
    doc.embedFont(StandardFonts.Helvetica),
    doc.embedFont(StandardFonts.HelveticaBold),
  ]);
  if (!(regular && bold)) {
    throw new Error("Could not load the PDF fonts.");
  }
  let page: PDFPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const ensureSpace = (height: number) => {
    if (y - height < MARGIN) {
      page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  };
  const draw = (text: string, x: number, font: PDFFont, size: number) =>
    page.drawText(printable(text), { color: black, font, size, x, y });

  return {
    line: (text, options = {}) => {
      ensureSpace(LINE_HEIGHT);
      draw(
        text,
        MARGIN,
        options.bold ? bold : regular,
        options.size ?? TEXT_SIZE
      );
      y -= LINE_HEIGHT;
    },
    row: (cells, columnWidth, isBold = false) => {
      ensureSpace(LINE_HEIGHT);
      for (const [index, cell] of cells.entries()) {
        draw(
          cell,
          MARGIN + index * columnWidth,
          isBold ? bold : regular,
          TEXT_SIZE
        );
      }
      y -= LINE_HEIGHT;
    },
    save: () => doc.save(),
    signatureLine: (label) => {
      ensureSpace(LINE_HEIGHT * 3);
      y -= LINE_HEIGHT * 2;
      page.drawLine({
        color: black,
        end: { x: MARGIN + 220, y },
        start: { x: MARGIN, y },
        thickness: 0.7,
      });
      y -= LINE_HEIGHT;
      draw(label, MARGIN, regular, TEXT_SIZE);
      y -= LINE_HEIGHT;
    },
    skip: (lines = 1) => {
      y -= LINE_HEIGHT * lines;
    },
  };
};

export const PDF_TITLE_SIZE = TITLE_SIZE;

export const downloadPdf = (filename: string, bytes: Uint8Array) => {
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(bytes)], { type: "application/pdf" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
