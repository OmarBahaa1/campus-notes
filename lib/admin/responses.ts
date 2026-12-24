import { CATEGORIES, DURATIONS, IMPACTS, LEGACY_TIME_WASTED } from "@/lib/options";

/** One sheet row, with multi-select cells already split. */
export type CheckInResponse = {
  row: number;
  timestamp: string; // ISO, or "" if the cell isn't a date
  age_range: string;
  academic_year: string;
  faculty_type: string;
  university: string;
  categories: string[];
  pain_score: number | null;
  impacts: string[];
  frequency: number | null;
  pain_point: string;
};

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

/** The script puts ' before text that looks like a formula; hide it again. */
const cellText = (v: unknown) => text(v).replace(/^'(?=[=+\-@])/, "");

const inRange = (v: unknown, max: number) => {
  const n = text(v) === "" ? NaN : Number(v);
  return n >= 1 && n <= max ? n : null;
};

/** Splits a multi-select cell. A Set, so a repeated label counts once per response. */
const splitList = (v: unknown) => [
  ...new Set(cellText(v).split(/[,،]/).map((s) => s.trim()).filter(Boolean)),
];

export function toResponse(cells: Record<string, unknown>): CheckInResponse {
  const time = new Date(text(cells.timestamp));
  return {
    row: Number(cells.row),
    timestamp: Number.isNaN(time.getTime()) ? "" : time.toISOString(),
    age_range: cellText(cells.age_range),
    academic_year: cellText(cells.academic_year),
    faculty_type: cellText(cells.faculty_type),
    university: cellText(cells.university),
    categories: splitList(cells.category),
    pain_score: inRange(cells.pain_score, 10),
    impacts: splitList(cells.time_wasted_hours),
    frequency: inRange(cells.frequency, 5),
    pain_point: cellText(cells.pain_point),
  };
}

export type NoteLine = { category: string; reasons: string[]; note: string };

/** Reads `[problem: reason, reason | "note"]` lines. Older free-text answers stay as they are. */
export function parseNotes(painPoint: string): NoteLine[] {
  return painPoint
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const m = line.trim().match(/^\[([^:|\]]+)(?::([^|\]]*))?(?:\|\s*"(.*)"\s*)?\]$/);
      if (!m) return { category: "", reasons: [], note: line.trim() };
      return {
        category: m[1].trim(),
        reasons: (m[2] ?? "").split(",").map((r) => r.trim()).filter(Boolean),
        note: (m[3] ?? "").trim(),
      };
    });
}

/* ---------- numbers ---------- */

export type Count = { label: string; count: number };

function average(values: (number | null)[]): number | null {
  const known = values.filter((v) => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
}

function tally(lists: string[][]) {
  const counts = new Map<string, number>();
  for (const label of lists.flat()) counts.set(label, (counts.get(label) ?? 0) + 1);
  return counts;
}

export function summarize(responses: CheckInResponse[]) {
  const problems = tally(responses.map((r) => r.categories));
  const impacts = tally(responses.map((r) => r.impacts));
  const pick = (counts: Map<string, number>, labels: readonly string[]): Count[] =>
    labels.map((label) => ({ label, count: counts.get(label) ?? 0 }));

  // Known options always show, even at zero; labels edited by hand in the sheet are added after.
  const categories = pick(problems, [...new Set([...CATEGORIES, ...problems.keys()])]).sort(
    (a, b) => b.count - a.count,
  );
  const known: string[] = [...IMPACTS, ...LEGACY_TIME_WASTED];
  const other = [
    ...LEGACY_TIME_WASTED.filter((label) => impacts.has(label)),
    ...[...impacts.keys()].filter((label) => !known.includes(label)),
  ];

  return {
    total: responses.length,
    avgPain: average(responses.map((r) => r.pain_score)),
    avgFrequency: average(responses.map((r) => r.frequency)),
    categories,
    topCategories: categories.filter((c) => c.count > 0 && c.count === categories[0].count),
    durations: pick(impacts, DURATIONS),
    effects: pick(impacts, IMPACTS.slice(DURATIONS.length)),
    otherImpacts: pick(impacts, other),
    painScores: Array.from({ length: 10 }, (_, i) => ({
      score: i + 1,
      count: responses.filter((r) => r.pain_score === i + 1).length,
    })),
  };
}

/* ---------- filters ---------- */

/** Folds Arabic spelling variants, so "القاهره" finds "القاهرة". */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();

export const NO_UNIVERSITY = "none";
export type Filters = { search: string; category: string; university: string; minPain: number };
export const NO_FILTERS: Filters = { search: "", category: "", university: "", minPain: 0 };

/** University is free text, so spelling variants of one name share an option. Most common first. */
export function universityOptions(responses: CheckInResponse[]) {
  const options = new Map<string, Count & { value: string }>();
  for (const { university } of responses) {
    const value = university ? `u:${fold(university)}` : NO_UNIVERSITY;
    const option = options.get(value);
    if (option) option.count++;
    else options.set(value, { value, label: university || "مش مكتوبة", count: 1 });
  }
  return [...options.values()].sort((a, b) => b.count - a.count);
}

export function applyFilters(responses: CheckInResponse[], f: Filters) {
  const words = fold(f.search).split(" ").filter(Boolean);
  return responses.filter((r) => {
    if (f.category && !r.categories.includes(f.category)) return false;
    if (f.university) {
      const value = r.university ? `u:${fold(r.university)}` : NO_UNIVERSITY;
      if (value !== f.university) return false;
    }
    if (f.minPain && (r.pain_score ?? 0) < f.minPain) return false;
    if (!words.length) return true;
    const haystack = fold(
      [r.pain_point, r.university, r.faculty_type, r.academic_year, ...r.categories, ...r.impacts].join(" "),
    );
    return words.every((w) => haystack.includes(w));
  });
}

/* ---------- CSV ---------- */

const cairoTime = (iso: string) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Africa/Cairo" }) : "";

/** Same 10 columns, in the sheet's order. */
export function toCsv(responses: CheckInResponse[]): string {
  const columns: [string, (r: CheckInResponse) => string | number][] = [
    ["timestamp", (r) => cairoTime(r.timestamp)],
    ["age_range", (r) => r.age_range],
    ["academic_year", (r) => r.academic_year],
    ["faculty_type", (r) => r.faculty_type],
    ["university", (r) => r.university],
    ["category", (r) => r.categories.join(", ")],
    ["pain_score", (r) => r.pain_score ?? ""],
    ["time_wasted_hours", (r) => r.impacts.join(", ")],
    ["frequency", (r) => r.frequency ?? ""],
    ["pain_point", (r) => r.pain_point],
  ];
  const cell = (v: string | number) => {
    // Student text must not run as a formula when the file is opened in Excel.
    const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    columns.map(([name]) => name),
    ...responses.map((r) => columns.map(([, get]) => cell(get(r)))),
  ];
  // The BOM tells Excel the file is UTF-8; without it Arabic turns to symbols.
  return "\uFEFF" + lines.map((l) => l.join(",")).join("\r\n");
}
