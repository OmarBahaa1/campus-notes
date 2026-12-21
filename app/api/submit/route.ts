import {
  ACADEMIC_YEARS,
  AGE_RANGES,
  CATEGORIES,
  FACULTY_TYPES,
  PAIN_MAX,
  PAIN_MIN,
  TIME_WASTED,
  UNIVERSITY_MAX,
} from "@/lib/options";

const bad = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const oneOf = (list: readonly string[], v: string) => list.includes(v);
const intIn = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad("البيانات اللي وصلت مش مفهومة. جرب تاني.");
  }
  if (!body || typeof body !== "object") {
    return bad("البيانات اللي وصلت مش مفهومة. جرب تاني.");
  }

  // Honeypot: pretend success so bots don't retry.
  if (str(body.website) !== "") {
    return Response.json({ ok: true });
  }

  const age_range = str(body.age_range);
  const academic_year = str(body.academic_year);
  const faculty_type = str(body.faculty_type);
  const university = str(body.university).slice(0, UNIVERSITY_MAX);
  const category = str(body.category);
  const pain_score = body.pain_score;
  const time_wasted_hours = str(body.time_wasted_hours);
  const frequency = body.frequency;
  const pain_point = str(body.pain_point);

  if (!oneOf(AGE_RANGES, age_range)) return bad("اختار سنك.");
  if (!oneOf(ACADEMIC_YEARS, academic_year)) return bad("اختار إنت في سنة كام.");
  if (!oneOf(FACULTY_TYPES, faculty_type)) return bad("اختار نوع كليتك.");
  if (!oneOf(CATEGORIES, category)) return bad("اختار المشكلة في أنهي ناحية.");
  if (!intIn(pain_score, 1, 10)) return bad("حدد بتضايقك قد إيه من ١ لـ ١٠.");
  if (!oneOf(TIME_WASTED, time_wasted_hours)) return bad("اختار بتضيع منك كام ساعة.");
  if (!intIn(frequency, 1, 5)) return bad("اختار بتحصل قد إيه من ١ لـ ٥.");
  if (pain_point.length < PAIN_MIN) return bad("اكتب تفاصيل أكتر شوية عن اللي بيحصل.");
  if (pain_point.length > PAIN_MAX) return bad("الكلام طويل شوية، حاول تختصره.");

  const webhook = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhook) {
    console.error("GOOGLE_SHEET_WEBHOOK_URL is not set");
    return bad("فيه مشكلة عندنا مش عندك. جرب تاني بعد شوية.", 500);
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
      return bad("مقدرناش نحفظ ملاحظتك دلوقتي. جرب تاني كمان شوية.", 502);
    }
  } catch (err) {
    console.error("Webhook error", err);
    return bad("السيرفر اتأخر في الرد. جرب تاني كمان شوية.", 504);
  }

  return Response.json({ ok: true });
}
