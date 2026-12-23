import {
  ACADEMIC_YEARS,
  AGE_RANGES,
  CATEGORIES,
  FACULTY_TYPES,
  IMPACTS,
  LEGACY_TIME_WASTED,
  LIST_SEPARATOR,
  NOTE_MAX,
  PAIN_MAX,
  PAIN_MIN,
  REASONS,
  UNIVERSITY_MAX,
  isDuration,
} from "@/lib/options";

const bad = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const oneOf = (list: readonly string[], v: string) => list.includes(v);
const intIn = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/**
 * Multi-select answer as one-cell text. Accepts a list (or a single string, from
 * a tab opened before that question became multi-select). Uses the options' own
 * order so the same picks always read the same; "" if empty or anything is invalid.
 */
function listCell(options: readonly string[], v: unknown): string {
  const picked: unknown[] = Array.isArray(v) ? v : [v];
  if (!picked.every((p) => typeof p === "string" && options.includes(p))) return "";
  return options.filter((o) => picked.includes(o)).join(LIST_SEPARATOR);
}

function impactCell(v: unknown): string {
  if (Array.isArray(v) && v.filter(isDuration).length > 1) return "";
  return listCell(IMPACTS, v) || listCell(LEGACY_TIME_WASTED, typeof v === "string" ? v : null);
}

/**
 * Per-problem details as one readable cell, one line per picked problem:
 *   [المواصلات: الطريق زحمة, بوصل متأخر | "note"]
 * Notes lose line breaks and double quotes so the format stays easy to parse.
 * Returns null if the shape is wrong or a reason isn't on that problem's list,
 * and "" if nothing was tapped or written for any problem.
 */
function detailsCell(v: unknown, category: string): string | null {
  if (!Array.isArray(v)) return null;
  const lines = new Map<string, string>();
  let answered = false;
  const picked = category.split(LIST_SEPARATOR);
  for (const d of v as unknown[]) {
    if (!d || typeof d !== "object") return null;
    const { category: name, reasons, note } = d as Record<string, unknown>;
    if (typeof name !== "string" || !picked.includes(name) || !Array.isArray(reasons)) return null;
    if (!reasons.every((r) => REASONS[name].includes(r))) return null;
    const tapped = REASONS[name].filter((r) => reasons.includes(r)).join(", ");
    const text = str(note).slice(0, NOTE_MAX).replace(/\s+/g, " ").replace(/"/g, "'");
    if (tapped || text) answered = true;
    lines.set(name, `[${name}${tapped && `: ${tapped}`}${text && ` | "${text}"`}]`);
  }
  return answered ? picked.map((c) => lines.get(c) ?? `[${c}]`).join("\n") : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad("فيه حاجة وصلت غلط. جرّب تاني.");
  }
  if (!body || typeof body !== "object") {
    return bad("فيه حاجة وصلت غلط. جرّب تاني.");
  }

  // Honeypot: pretend success so bots don't retry.
  if (str(body.website) !== "") {
    return Response.json({ ok: true });
  }

  const age_range = str(body.age_range);
  const academic_year = str(body.academic_year);
  const faculty_type = str(body.faculty_type);
  const university = str(body.university).slice(0, UNIVERSITY_MAX);
  const category = listCell(CATEGORIES, body.category);
  const pain_score = body.pain_score;
  const time_wasted_hours = impactCell(body.time_wasted_hours);
  const frequency = body.frequency;

  if (!oneOf(AGE_RANGES, age_range)) return bad("اختار عندك كام سنة.");
  if (!oneOf(ACADEMIC_YEARS, academic_year)) return bad("اختار إنت في سنة كام.");
  if (!oneOf(FACULTY_TYPES, faculty_type)) return bad("اختار كليتك.");
  if (!category) return bad("اختار حاجة واحدة على الأقل مضايقاك.");
  if (!intIn(pain_score, 1, 10)) return bad("حدد بتضايقك قد إيه من ١ لـ ١٠.");
  if (!time_wasted_hours) return bad("اختار الموضوع بياخد منك قد إيه أو مأثر عليك إزاي.");
  if (!intIn(frequency, 1, 5)) return bad("اختار بتتكرر كل قد إيه.");

  let pain_point: string;
  if (body.details !== undefined) {
    const cell = detailsCell(body.details, category);
    if (cell === null) return bad("فيه حاجة وصلت غلط. جرّب تاني.");
    if (!cell) return bad("علّم على حاجة واحدة على الأقل من اللي بيحصل.");
    pain_point = cell;
  } else {
    // A tab opened before per-problem details shipped sends one free-text answer.
    pain_point = str(body.pain_point);
    if (pain_point.length < PAIN_MIN) return bad("احكي أكتر شوية عن اللي بيحصل.");
    if (pain_point.length > PAIN_MAX) return bad("الكلام طويل شوية، اختصره حبة.");
  }

  const webhook = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhook) {
    console.error("GOOGLE_SHEET_WEBHOOK_URL is not set");
    return bad("المشكلة من عندنا مش من عندك. جرّب تاني كمان شوية.", 500);
  }

  const payload = {
    age_range,
    academic_year,
    faculty_type,
    university,
    category,
    pain_score,
    time_wasted_hours,
    frequency,
    pain_point,
    timestamp: new Date().toISOString(),
  };

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
    });
    const text = await res.text();
    let result: { ok?: boolean } = {};
    try {
      result = JSON.parse(text);
    } catch {
      // Apps Script returned non-JSON (e.g. an HTML error page)
    }
    if (!res.ok || result.ok !== true) {
      console.error("Webhook failed", res.status, text.slice(0, 300));
      return bad("معرفناش نحفظ كلامك دلوقتي. جرّب تاني كمان شوية.", 502);
    }
  } catch (err) {
    console.error("Webhook error", err);
    return bad("الموضوع طوّل ومكملش. جرّب تاني كمان شوية.", 504);
  }

  return Response.json({ ok: true });
}
