"use client";

import { useState } from "react";
import {
  ACADEMIC_YEARS,
  AGE_RANGES,
  CATEGORIES,
  FACULTY_TYPES,
  FREQUENCIES,
  PAIN_MAX,
  PAIN_MIN,
  TIME_WASTED,
  UNIVERSITY_MAX,
  painLabel,
} from "@/lib/options";
import {
  CATEGORY_LINES,
  FREQUENCY_LINES,
  HOST_DEFAULT,
  STORY_PLACEHOLDERS,
  TIME_LINES,
  YEAR_LINES,
  painLine,
} from "@/lib/host";
import { useSound } from "@/lib/useSound";
import Host from "./Host";
import type { Mood } from "./HostAvatar";

type Step = "intro" | "profile" | "category" | "impact" | "story" | "done";
const STEPS = ["profile", "category", "impact", "story"] as const;
const ORDER: Step[] = ["intro", ...STEPS, "done"];

const ar = (n: number) => n.toLocaleString("ar-EG");

export default function CheckIn() {
  const sound = useSound();

  const [step, setStep] = useState<Step>("intro");
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [line, setLine] = useState<string>(HOST_DEFAULT.intro);

  const [ageRange, setAgeRange] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [facultyType, setFacultyType] = useState("");
  const [category, setCategory] = useState("");
  const [painScore, setPainScore] = useState<number | null>(null);
  const [timeWasted, setTimeWasted] = useState("");
  const [frequency, setFrequency] = useState<number | null>(null);
  const [painPoint, setPainPoint] = useState("");
  const [university, setUniversity] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const stepIndex = STEPS.indexOf(step as (typeof STEPS)[number]);
  const storyLength = painPoint.trim().length;

  const mood: Mood =
    step === "intro"
      ? "welcome"
      : step === "done"
        ? "happy"
        : step === "impact" && painScore !== null && painScore >= 9
          ? "shocked"
          : (step === "impact" || step === "story") && painScore !== null && painScore >= 7
            ? "concerned"
            : "listening";

  function go(next: Step, hostLine?: string, quiet = false) {
    if (!quiet) sound.whoosh();
    setDir(ORDER.indexOf(next) >= ORDER.indexOf(step) ? "fwd" : "back");
    setError("");
    setStep(next);
    setLine(hostLine ?? HOST_DEFAULT[next]);
  }

  function back() {
    const prev = ORDER[ORDER.indexOf(step) - 1];
    if (prev) go(prev, prev === "impact" && category ? CATEGORY_LINES[category] : undefined);
  }

  /** Wrap a selection handler with the click sound. */
  function tap<T>(fn: (v: T) => void) {
    return (v: T) => {
      sound.click();
      fn(v);
    };
  }

  async function submit() {
    if (storyLength < PAIN_MIN) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age_range: ageRange,
          academic_year: academicYear,
          faculty_type: facultyType,
          university: university.trim(),
          category,
          pain_score: painScore,
          time_wasted_hours: timeWasted,
          frequency,
          pain_point: painPoint.trim(),
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "حصلت مشكلة واحنا بنبعت. جرب تاني كمان شوية.");
        return;
      }
      sound.chime();
      go("done", undefined, true);
    } catch {
      setError("مفيش اتصال بالإنترنت أو السيرفر مش بيرد. اتأكد من النت وجرب تاني.");
    } finally {
      setLoading(false);
    }
  }

  function again() {
    // Keep the profile, reset the rest.
    setCategory("");
    setPainScore(null);
    setTimeWasted("");
    setFrequency(null);
    setPainPoint("");
    setCopied(false);
    go("category", "تمام، قولي المشكلة التانية في أنهي ناحية؟");
  }

  async function copyLink() {
    sound.click();
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const t = document.createElement("textarea");
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const anim = dir === "fwd" ? "slide-fwd" : "slide-back";

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_0_var(--color-line),0_12px_32px_-20px_rgba(26,26,26,0.25)]">
      <div className="border-b border-line bg-paper/40 px-5 pb-4 pt-5">
        <Host line={line} mood={mood} />
        {stepIndex >= 0 && <Progress index={stepIndex} />}
      </div>

      <div key={step} className={`${anim} px-5 pb-5 pt-5`}>
        {step === "intro" && (
          <>
            <h1 className="text-2xl font-semibold leading-10">
              إيه أكتر حاجة بتضايقك في حياتك الجامعية؟
            </h1>
            <p className="mt-2 leading-8 text-muted">
              كام سؤال سريع بالضغط، وسطرين تكتب فيهم اللي بيحصل.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
              {["٤ خطوات", "أقل من دقيقة", "من غير اسم"].map((t) => (
                <li key={t} className="rounded-full border border-line bg-paper px-3 py-1">
                  {t}
                </li>
              ))}
            </ul>
            <Footer>
              <Primary onClick={() => go("profile")}>يلا بينا</Primary>
            </Footer>
          </>
        )}

        {step === "profile" && (
          <>
            <Field label="سنك">
              <Pills options={AGE_RANGES} value={ageRange} onPick={tap(setAgeRange)} isolate />
            </Field>
            <Field label="سنة كام؟">
              <Pills
                options={ACADEMIC_YEARS}
                value={academicYear}
                onPick={tap((v: string) => {
                  setAcademicYear(v);
                  setLine(YEAR_LINES[v]);
                })}
              />
            </Field>
            <Field label="كليتك أقرب لإيه؟">
              <Pills options={FACULTY_TYPES} value={facultyType} onPick={tap(setFacultyType)} />
            </Field>
            <Footer>
              <Back onClick={back} />
              <Primary
                onClick={() => go("category")}
                disabled={!ageRange || !academicYear || !facultyType}
              >
                التالي
              </Primary>
            </Footer>
          </>
        )}

        {step === "category" && (
          <>
            <Title>المشكلة في أنهي ناحية؟</Title>
            <Pills
              options={CATEGORIES}
              value={category}
              onPick={(v) => {
                setCategory(v);
                go("impact", CATEGORY_LINES[v]);
              }}
            />
            <Footer>
              <Back onClick={back} />
            </Footer>
          </>
        )}

        {step === "impact" && (
          <>
            <Field label="بتضايقك قد إيه؟">
              <PainSlider
                value={painScore}
                onChange={(v) => {
                  if (v !== painScore) sound.tick(v);
                  setPainScore(v);
                  setLine(painLine(v));
                }}
              />
            </Field>
            <Field label="بتضيع منك كام ساعة في الأسبوع؟">
              <Pills
                options={TIME_WASTED}
                value={timeWasted}
                onPick={tap((v: string) => {
                  setTimeWasted(v);
                  setLine(TIME_LINES[v]);
                })}
              />
            </Field>
            <Field label="بتحصل قد إيه؟">
              <FrequencyScale
                value={frequency}
                onPick={tap((v: number) => {
                  setFrequency(v);
                  setLine(FREQUENCY_LINES[v]);
                })}
              />
            </Field>
            <Footer>
              <Back onClick={back} />
              <Primary
                onClick={() => go("story")}
                disabled={painScore === null || !timeWasted || !frequency}
              >
                التالي
              </Primary>
            </Footer>
          </>
        )}

        {step === "story" && (
          <>
            <label htmlFor="story" className="text-lg font-semibold">
              إيه اللي بيحصل بالظبط؟
            </label>
            <textarea
              id="story"
              autoFocus
              rows={4}
              maxLength={PAIN_MAX}
              value={painPoint}
              onChange={(e) => setPainPoint(e.target.value)}
              placeholder={STORY_PLACEHOLDERS[category] ?? STORY_PLACEHOLDERS["حاجة تانية"]}
              className="mt-3 w-full resize-none rounded-xl border border-line bg-paper/60 p-4 leading-7 shadow-[inset_0_1px_2px_rgba(26,26,26,0.04)] outline-none transition-colors placeholder:text-muted/70 focus:border-accent focus:bg-white"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-muted">
              <span>
                {storyLength < PAIN_MIN
                  ? `جملة واحدة على الأقل (${ar(PAIN_MIN)} حروف أو أكتر)`
                  : "تمام كده."}
              </span>
              <span className="tabular-nums">
                {ar(painPoint.length)} / {ar(PAIN_MAX)}
              </span>
            </div>

            <label htmlFor="university" className="mt-4 block text-sm">
              الجامعة <span className="text-muted">(اختياري)</span>
            </label>
            <input
              id="university"
              type="text"
              maxLength={UNIVERSITY_MAX}
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="مثلاً: جامعة القاهرة"
              className="mt-2 h-12 w-full rounded-xl border border-line bg-paper/60 px-4 outline-none transition-colors placeholder:text-muted/70 focus:border-accent focus:bg-white"
            />

            {/* Honeypot: hidden from people, bots tend to fill it */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <Footer>
              <Back onClick={back} />
              <Primary onClick={submit} disabled={storyLength < PAIN_MIN || loading}>
                {loading ? "بنبعت..." : "ابعت"}
              </Primary>
            </Footer>
          </>
        )}

        {step === "done" && (
          <>
            <h1 className="text-2xl font-semibold leading-10">كل ملاحظة بتتقري.</h1>
            <p className="mt-2 leading-8 text-muted">
              لو تعرف حد في الكلية عنده حاجة بتضايقه هو كمان، ابعتله اللينك.
            </p>
            <Footer stacked>
              <Primary onClick={copyLink}>
                {copied ? "اتنسخ اللينك" : "انسخ اللينك عشان تشاركه"}
              </Primary>
              <button
                type="button"
                onClick={again}
                className="h-11 rounded-xl text-sm text-muted transition-colors hover:text-ink"
              >
                عندي مشكلة تانية
              </button>
            </Footer>
            <p className="sr-only" aria-live="polite">
              {copied ? "تم نسخ اللينك" : ""}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- small pieces ---------- */

const SPRING = "transition-[transform,box-shadow,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]";

function Progress({ index }: { index: number }) {
  return (
    <div className="mt-4 flex items-center gap-3" aria-label={`خطوة ${index + 1} من ${STEPS.length}`}>
      <div className="flex flex-1 gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className="relative h-1 flex-1 overflow-hidden rounded-full bg-line">
            <span
              className="absolute inset-y-0 right-0 rounded-full bg-accent transition-[width] duration-500 ease-out"
              style={{ width: i <= index ? "100%" : "0%" }}
            />
          </span>
        ))}
      </div>
      <span className="text-xs tabular-nums text-muted">
        {ar(index + 1)} / {ar(STEPS.length)}
      </span>
    </div>
  );
}

function Title({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-lg font-semibold">{children}</h2>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-5 last:mb-0">
      <legend className="mb-2.5 text-[0.95rem] font-medium">{label}</legend>
      {children}
    </fieldset>
  );
}

function Pills({
  options,
  value,
  onPick,
  isolate,
}: {
  options: readonly string[];
  value: string;
  onPick: (v: string) => void;
  isolate?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => {
        const active = value === o;
        return (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onPick(o)}
            className={`rounded-full border px-4 py-2 text-[0.92rem] ${SPRING} active:translate-y-[1px] ${
              active
                ? "pill-pop border-accent bg-accent text-paper shadow-[0_2px_0_0_#2A4038] active:shadow-[0_1px_0_0_#2A4038]"
                : "border-line bg-white text-ink shadow-[0_2px_0_0_var(--color-line)] hover:-translate-y-[1px] hover:border-ink/25 hover:shadow-[0_3px_0_0_var(--color-line)] active:shadow-[0_1px_0_0_var(--color-line)]"
            }`}
          >
            {isolate ? <bdi>{o}</bdi> : o}
          </button>
        );
      })}
    </div>
  );
}

const PAIN_COLORS = {
  calm: "#7C9A84", // muted sage, 1-3
  warm: "#C8913E", // warm amber, 4-7
  hot: "#B5573F", // muted terracotta, 8-10
};

function painColor(score: number) {
  if (score <= 3) return PAIN_COLORS.calm;
  if (score <= 7) return PAIN_COLORS.warm;
  return PAIN_COLORS.hot;
}

function PainSlider({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const shown = value ?? 5;
  const touched = value !== null;
  return (
    <div
      className="pain-wrap"
      style={
        {
          "--pain": touched ? painColor(shown) : "#C9C6BD",
          "--fill": `${((shown - 1) / 9) * 100}%`,
        } as React.CSSProperties
      }
    >
      <div className="flex items-center gap-4">
        <div className="w-16 text-center">
          <span
            key={shown + String(touched)}
            className="pain-number block text-5xl font-semibold leading-none tabular-nums"
          >
            {ar(shown)}
          </span>
          <span className="mt-1 block text-[0.7rem] text-muted">من {ar(10)}</span>
        </div>
        <div className="flex-1">
          <p className="pain-label mb-1 text-sm font-medium">
            {touched ? painLabel(shown) : "حرّك المؤشر"}
          </p>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={shown}
            aria-label="بتضايقك قد إيه من ١ لـ ١٠"
            aria-valuetext={`${shown}: ${painLabel(shown)}`}
            onChange={(e) => onChange(Number(e.target.value))}
            onPointerDown={() => {
              if (!touched) onChange(shown);
            }}
            className="pain-range w-full"
          />
          <div className="flex justify-between text-[0.7rem] text-muted">
            <span>خفيفة</span>
            <span>مش مستحملها</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function FrequencyScale({ value, onPick }: { value: number | null; onPick: (v: number) => void }) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-2" role="radiogroup">
        {FREQUENCIES.map((f) => {
          const active = value === f.value;
          return (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={f.label}
              onClick={() => onPick(f.value)}
              className={`h-11 rounded-xl border text-base font-medium ${SPRING} active:translate-y-[1px] ${
                active
                  ? "pill-pop border-accent bg-accent text-paper shadow-[0_2px_0_0_#2A4038] active:shadow-[0_1px_0_0_#2A4038]"
                  : "border-line bg-white shadow-[0_2px_0_0_var(--color-line)] hover:border-ink/25 active:shadow-[0_1px_0_0_var(--color-line)]"
              }`}
            >
              {ar(f.value)}
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[0.7rem] text-muted">
        <span>نادراً</span>
        <span>كل يوم</span>
      </div>
    </div>
  );
}

function Footer({ children, stacked }: { children: React.ReactNode; stacked?: boolean }) {
  return (
    <div className={`mt-6 flex gap-3 ${stacked ? "flex-col" : "items-center"}`}>{children}</div>
  );
}

function Primary({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-12 flex-1 rounded-xl bg-ink px-5 text-[0.95rem] font-medium text-paper shadow-[0_3px_0_0_#000] ${SPRING} hover:-translate-y-[1px] hover:shadow-[0_4px_0_0_#000] active:translate-y-[2px] active:shadow-[0_1px_0_0_#000] disabled:pointer-events-none disabled:opacity-25 disabled:shadow-none`}
    >
      {children}
    </button>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-12 rounded-xl border border-line bg-white px-5 text-sm text-muted shadow-[0_3px_0_0_var(--color-line)] ${SPRING} hover:text-ink active:translate-y-[2px] active:shadow-[0_1px_0_0_var(--color-line)]`}
    >
      رجوع
    </button>
  );
}
