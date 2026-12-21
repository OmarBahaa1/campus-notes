import { CATEGORIES, FACULTY_MAX, PAIN_MAX, PAIN_MIN } from "@/lib/options";

const bad = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad("البيانات اللي وصلت مش مفهومة. جرب تاني.");
  }

  // Honeypot: pretend success so bots don't retry.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return Response.json({ ok: true });
  }

  const category = typeof body.category === "string" ? body.category : "";
  const painPoint = typeof body.pain_point === "string" ? body.pain_point.trim() : "";
  const faculty = typeof body.faculty === "string" ? body.faculty.trim().slice(0, FACULTY_MAX) : "";
  const frequency = Number(body.frequency);

  if (!(CATEGORIES as readonly string[]).includes(category)) {
    return bad("اختار المجال الأول.");
  }
  if (painPoint.length < PAIN_MIN) {
    return bad("اكتب تفاصيل أكتر شوية عن اللي بيحصل.");
  }
  if (painPoint.length > PAIN_MAX) {
    return bad("الكلام طويل شوية، حاول تختصره.");
  }
  if (!Number.isInteger(frequency) || frequency < 1 || frequency > 5) {
    return bad("اختار بيحصل قد إيه من ١ لـ ٥.");
  }

  const webhook = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhook) {
    console.error("GOOGLE_SHEET_WEBHOOK_URL is not set");
    return bad("فيه مشكلة عندنا مش عندك. جرب تاني بعد شوية.", 500);
  }

  const payload = {
    category,
    pain_point: painPoint,
    faculty,
    frequency,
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
