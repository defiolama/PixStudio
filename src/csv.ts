import { FONTS, TextSpec } from "./data";
import type { CustomFont } from "./fonts";

export const CSV_HEADERS = [
  "filename",
  "text",
  "font",
  "size",
  "color",
  "bold",
  "italic",
  "shadow",
] as const;

export interface CsvRow {
  filename: string;
  text: string;
  font: string;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  shadow: boolean;
}

/* ------------------------------- generation ------------------------------- */

/** Escape a single CSV field, quoting when it contains a comma, quote or newline. */
function esc(v: string | number | boolean): string {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const EXAMPLE_ROWS: CsvRow[] = [
  {
    filename: "photo-001.jpg",
    text: "Summer Sale",
    font: "display",
    size: 10,
    color: "#ffffff",
    bold: true,
    italic: false,
    shadow: true,
  },
  {
    filename: "photo-002.jpg",
    text: "50% Off Today",
    font: "montserrat",
    size: 12,
    color: "#f6d365",
    bold: true,
    italic: false,
    shadow: true,
  },
  {
    filename: "photo-003.jpg",
    text: "New arrivals,\nshop now",
    font: "bebas",
    size: 9,
    color: "#0084ff",
    bold: false,
    italic: true,
    shadow: false,
  },
];

/**
 * Build a template CSV. When `files` are supplied the rows are pre-seeded with
 * those real filenames so the user can fill in styling for exactly their batch.
 */
export function buildTemplateCsv(files?: { name: string; text?: TextSpec }[]): string {
  const head = CSV_HEADERS.join(",");
  const rows: string[] = [];

  if (files?.length) {
    files.forEach((f) => {
      const t = f.text;
      rows.push(
        [
          esc(f.name),
          esc(t?.value ?? ""),
          t?.font ?? "display",
          t?.size ?? 10,
          t?.color ?? "#ffffff",
          (t?.weight ?? 700) >= 700,
          t?.italic ?? false,
          t?.shadow ?? true,
        ].join(",")
      );
    });
  } else {
    EXAMPLE_ROWS.forEach((r) => {
      rows.push(
        [esc(r.filename), esc(r.text), r.font, r.size, r.color, r.bold, r.italic, r.shadow].join(",")
      );
    });
  }

  return [head, ...rows].join("\r\n");
}

export function downloadCsv(content: string, filename = "pixstudio-batch-template.csv") {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* --------------------------------- parsing -------------------------------- */

/**
 * Minimal but correct CSV reader: handles quoted fields, escaped quotes,
 * commas inside quotes and CRLF / LF line endings.
 */
export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let i = 0;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    // ignore completely empty trailing lines
    if (row.length > 1 || row[0].trim() !== "") rows.push(row);
    row = [];
  };

  while (i < input.length) {
    const c = input[i];
    if (quoted) {
      if (c === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      pushField();
    } else if (c === "\n") {
      pushRow();
    } else if (c !== "\r") {
      field += c;
    }
    i++;
  }
  pushRow();
  return rows;
}

const toBool = (v: string | undefined, fallback: boolean): boolean => {
  if (v === undefined) return fallback;
  const s = v.trim().toLowerCase();
  if (["true", "1", "yes", "y", "on"].includes(s)) return true;
  if (["false", "0", "no", "n", "off", ""].includes(s)) return false;
  return fallback;
};

const toColor = (v: string | undefined, fallback: string): string => {
  if (!v) return fallback;
  const s = v.trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return `#${s.toLowerCase()}`;
  return fallback;
};

const toSize = (v: string | undefined, fallback: number): number => {
  const n = parseFloat(String(v ?? ""));
  if (isNaN(n)) return fallback;
  return Math.max(1, Math.min(40, Math.round(n * 100) / 100));
};

/** Resolve a font id, label or family name to a usable font id. */
export function toFontId(
  v: string | undefined,
  custom: CustomFont[],
  fallback = "display"
): string {
  if (!v) return fallback;
  const s = v.trim().toLowerCase();
  if (!s) return fallback;
  const pool: { id: string; label: string; family?: string }[] = [
    ...FONTS.map((f) => ({ id: f.id, label: f.label, family: f.family })),
    ...custom.map((f) => ({ id: f.id, label: f.label, family: f.family })),
  ];
  return (
    pool.find((f) => f.id.toLowerCase() === s)?.id ??
    pool.find((f) => f.label.toLowerCase() === s)?.id ??
    pool.find((f) => (f.family ?? "").toLowerCase() === s)?.id ??
    fallback
  );
}

/**
 * Parse raw CSV text into validated rows. The header row is optional and
 * detected by the presence of the literal "filename" cell.
 */
export function parseBatchCsv(input: string, custom: CustomFont[]): CsvRow[] {
  const table = parseCsv(input);
  if (!table.length) return [];

  const first = table[0].map((c) => c.trim().toLowerCase());
  const hasHeader = first.includes("filename");
  const body = hasHeader ? table.slice(1) : table;

  const idx = hasHeader
    ? {
        filename: first.indexOf("filename"),
        text: first.indexOf("text"),
        font: first.indexOf("font"),
        size: first.indexOf("size"),
        color: first.indexOf("color"),
        bold: first.indexOf("bold"),
        italic: first.indexOf("italic"),
        shadow: first.indexOf("shadow"),
      }
    : { filename: 0, text: 1, font: 2, size: 3, color: 4, bold: 5, italic: 6, shadow: 7 };

  const get = (cells: string[], n: number | undefined) => (n === undefined || n < 0 ? undefined : cells[n]);

  const out: CsvRow[] = [];
  for (const cells of body) {
    const filename = (get(cells, idx.filename) ?? "").trim();
    if (!filename) continue;
    out.push({
      filename,
      text: get(cells, idx.text) ?? "",
      font: toFontId(get(cells, idx.font), custom),
      size: toSize(get(cells, idx.size), 10),
      color: toColor(get(cells, idx.color), "#ffffff"),
      bold: toBool(get(cells, idx.bold), true),
      italic: toBool(get(cells, idx.italic), false),
      shadow: toBool(get(cells, idx.shadow), true),
    });
  }
  return out;
}

/** Loose filename match so "IMG_1234" still finds "IMG_1234.JPG" or "img_1234.jpg". */
export function matchFilename(a: string, b: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\.[^.]+$/, "").replace(/[\s_-]+/g, "");
  return norm(a) === norm(b);
}

export function csvToTextSpec(r: CsvRow): TextSpec {
  return {
    value: r.text,
    font: r.font,
    color: r.color,
    size: r.size,
    weight: r.bold ? 700 : 400,
    italic: r.italic,
    shadow: r.shadow,
  };
}
