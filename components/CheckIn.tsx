"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  ACADEMIC_YEARS,
  AGE_RANGES,
  CATEGORIES,
  EMPTY_DETAIL,
  FACULTY_TYPES,
  FREQUENCIES,
  IMPACTS,
  UNIVERSITY_MAX,
  isDuration,
  isNoteOk,
  painLabel,
  type Detail,
} from "@/lib/options";
import {
  AGAIN_LINE,
  FREQUENCY_LINES,
  HOST_DEFAULT,
  YEAR_LINES,
  categoryLine,
  impactLine,
  impactReaction,
  painLine,
  storyLine,
} from "@/lib/host";
import { useSound } from "@/lib/useSound";
import { Back, Primary, SPRING } from "./Buttons";
import DetailCards, { noteId } from "./DetailCards";
import Host from "./Host";
import ShareLink from "./ShareLink";
import type { Mood } from "./HostAvatar";

type Step = "intro" | "profile" | "category" | "impact" | "story" | "done";
const STEPS = ["profile", "category", "impact", "story"] as const;
const ORDER: Step[] = ["intro", ...STEPS, "done"];

const ar = (n: number) => n.toLocaleString("ar-EG");

// Longer than the server's own 10s limit, so a slow save still reports its real result.
const SEND_TIMEOUT_MS = 20_000;

function stepLabel(step: Step): string {
  if (step === "intro") return `${ar(STEPS.length)} خطوات بس`;
  if (step === "done") return "خلصنا";
  if (step === STEPS[STEPS.length - 1]) return "آخر خطوة";
  return `خطوة ${ar(ORDER.indexOf(step))} من ${ar(STEPS.length)}`;
}

function scrollToTop() {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
}

/** Ref callback: bring a newly shown error into view. */
function reveal(el: HTMLElement | null) {
  el?.scrollIntoView({ block: "center" });
}

export default function CheckIn() {
  const sound = useSound();

  const [step, setStep] = useState<Step>("intro");
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [line, setLine] = useState<string>(HOST_DEFAULT.intro);

  const [ageRange, setAgeRange] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [facultyType, setFacultyType] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [painScore, setPainScore] = useState<number | null>(null);
  const [impacts, setImpacts] = useState<string[]>([]);
  const [frequency, setFrequency] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<string, Detail>>({});
  const [openProblem, setOpenProblem] = useState("");
  const [showMissing, setShowMissing] = useState(false);
  const [university, setUniversity] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  // State updates land a render later; the ref stops a second tap in between.
  const sending = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  /** What the host says on arriving at a step. */
  function openingLine(next: Step): string {
    if (next === "category") return categoryLine(categories);
    if (next === "impact") return impactLine(categories.length);
    if (next === "story") return storyLine(categories.length);
    return HOST_DEFAULT[next];
  }

  function go(next: Step, hostLine?: string, quiet = false) {
    if (!quiet) sound.whoosh();
    setDir(ORDER.indexOf(next) >= ORDER.indexOf(step) ? "fwd" : "back");
    setError("");
    setStep(next);
    setLine(hostLine ?? openingLine(next));
    scrollToTop();
  }

  function back() {
    const prev = ORDER[ORDER.indexOf(step) - 1];
    if (prev) go(prev);
  }

  function toggleCategory(v: string) {
    const next = categories.includes(v) ? categories.filter((c) => c !== v) : [...categories, v];
    setCategories(next);
    setLine(categoryLine(next));
  }

  function toggleImpact(v: string) {
    const next = impacts.includes(v)
      ? impacts.filter((i) => i !== v)
      : [...impacts.filter((i) => !(isDuration(v) && isDuration(i))), v];
    setImpacts(next);
    setLine(impactReaction(next, categories.length));
  }

  function patchDetail(problem: string, patch: (d: Detail) => Partial<Detail>) {
    setDetails((all) => {
      const current = all[problem] ?? EMPTY_DETAIL;
      return { ...all, [problem]: { ...current, ...patch(current) } };
    });
  }

  function toggleReason(problem: string, reason: string) {
    patchDetail(problem, ({ reasons }) => ({
      reasons: reasons.includes(reason) ? reasons.filter((r) => r !== reason) : [...reasons, reason],
    }));
  }

  /** Wrap a selection handler with the click sound. */
  function tap<T>(fn: (v: T) => void) {
    return (v: T) => {
      sound.click();
      fn(v);
    };
  }

  /** Open the first problem still missing its note and put the cursor there. */
  function showFirstMissing(index: number) {
    sound.click();
    // Rendered right away: a closed card can't take focus, and iOS only opens the
    // keyboard when focus happens inside the tap itself.
    flushSync(() => {
      setShowMissing(true);
      setOpenProblem(categories[index]);
    });
    const note = document.getElementById(noteId(index));
    note?.focus({ preventScroll: true });
    setTimeout(() => reveal(note), 280); // once the card has finished opening
  }

  async function submit() {
    if (sending.current) return;
    const missing = categories.findIndex((c) => !isNoteOk(details[c]?.note ?? ""));
    if (missing !== -1) {
      showFirstMissing(missing);
      return;
    }
    sending.current = true;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), SEND_TIMEOUT_MS);
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        signal: abort.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age_range: ageRange,
          academic_year: academicYear,
          faculty_type: facultyType,
          university: university.trim(),
          category: categories,
          pain_score: painScore,
          time_wasted_hours: impacts,
          frequency,
          details: categories.map((c) => ({ category: c, ...(details[c] ?? EMPTY_DETAIL) })),
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "حصلت مشكلة وإحنا بنبعت. جرّب تاني كمان شوية.");
        return;
      }
      sound.chime();
      go("done", undefined, true);
    } catch {
      setError("النت شكله ضعيف ومعرفناش نبعت. متقلقش، كل إجاباتك لسه موجودة. جرّب تاني.");
    } finally {
      clearTimeout(timer);
      sending.current = false;
      setLoading(false);
    }
  }

  function again() {
    // Keep the profile, reset the rest.
    setCategories([]);
    setPainScore(null);
    setImpacts([]);
    setFrequency(null);
    setDetails({});
    setOpenProblem("");
    setShowMissing(false);
    go("category", AGAIN_LINE);
  }

  const anim = dir === "fwd" ? "slide-fwd" : "slide-back";

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_0_var(--color-line),0_12px_32px_-20px_rgba(26,26,26,0.25)]">
        <div className="border-b border-line bg-paper/40 px-5 pb-4 pt-4">
          <Progress step={step} />
          <Host line={line} mood={mood} label={stepLabel(step)} />
        </div>

        <div key={step} className={`${anim} px-5 pb-5 pt-5`}>
          {step === "intro" && (
            <>
              <h1 className="text-2xl font-semibold leading-10">
                إيه أكتر حاجة مضايقاك في الجامعة؟
              </h1>
              <p className="mt-2 text-pretty leading-8 text-muted">
                اختيارات على السريع، وسطر واحد منك عن اللي بيحصل.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
                {["أقل من دقيقة", "من غير اسم", "من غير تسجيل"].map((t) => (
                  <li key={t} className="rounded-full border border-line bg-paper px-3 py-1">
                    {t}
                  </li>
                ))}
              </ul>
              <Footer>
                <Primary onClick={() => go("profile")}>يلا نبدأ</Primary>
              </Footer>
            </>
          )}

          {step === "profile" && (
            <>
              <Field label="عندك كام سنة؟">
                <Pills options={AGE_RANGES} value={ageRange} onPick={tap(setAgeRange)} isolate />
              </Field>
              <Field label="في سنة كام؟">
                <Pills
                  options={ACADEMIC_YEARS}
                  value={academicYear}
                  onPick={tap((v: string) => {
                    setAcademicYear(v);
                    setLine(YEAR_LINES[v]);
                  })}
                />
              </Field>
              <Field label="كليتك إيه؟">
                <Pills options={FACULTY_TYPES} value={facultyType} onPick={tap(setFacultyType)} />
              </Field>
              <Footer>
                <Back onClick={back} />
                <Primary
                  onClick={() => go("category")}
                  disabled={!ageRange || !academicYear || !facultyType}
                >
                  كمّل
                </Primary>
              </Footer>
            </>
          )}

          {step === "category" && (
            <>
              <h2 id="category-title" className="text-lg font-semibold">
                إيه اللي مضايقك؟
              </h2>
              <p className="mb-4 mt-1 text-sm text-muted">اختار واحدة أو أكتر.</p>
              <CategoryCards selected={categories} onToggle={tap(toggleCategory)} />
              <Footer>
                <Back onClick={back} />
                <Primary onClick={() => go("impact")} disabled={categories.length === 0}>
                  كمّل
                </Primary>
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
              <Field label="الموضوع ده بياخد منك قد إيه أو مأثر عليك إزاي؟" hint="اختار واحدة أو أكتر.">
                <Pills options={IMPACTS} value={impacts} onPick={tap(toggleImpact)} />
              </Field>
              <Field label="بتتكرر كل قد إيه؟">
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
                  disabled={painScore === null || impacts.length === 0 || !frequency}
                >
                  كمّل
                </Primary>
              </Footer>
            </>
          )}

          {step === "story" && (
            <>
              <h2 className="text-lg font-semibold">إيه اللي بيحصل بالظبط؟</h2>
              <p className="mb-4 mt-1 text-sm text-muted">
                علّم على اللي ينطبق عليك، واكتب سطر واحد عن اللي حصل.
              </p>
              <DetailCards
                problems={categories}
                open={categories.includes(openProblem) ? openProblem : categories[0]}
                details={details}
                showMissing={showMissing}
                onOpen={tap(setOpenProblem)}
                onToggleReason={(problem, reason) => {
                  sound.click();
                  toggleReason(problem, reason);
                }}
                onNote={(problem, note) => patchDetail(problem, () => ({ note }))}
              />

              <label htmlFor="university" className="mt-4 block text-sm">
                الجامعة أو الكلية{" "}
                <span className="text-muted">(اختياري — بس عشان نعرف المشكلة فين أكتر)</span>
              </label>
              <input
                id="university"
                type="text"
                maxLength={UNIVERSITY_MAX}
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="مثلاً: هندسة القاهرة"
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
                  ref={reveal}
                  role="alert"
                  className="mt-4 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
                >
                  {error}
                </p>
              )}

              <Footer>
                <Back onClick={back} disabled={loading} />
                <Primary onClick={submit} disabled={loading}>
                  {loading ? (
                    <span className="flex items-center justify-center gap-2.5" role="status">
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-paper/30 border-t-paper"
                      />
                      بيتبعت...
                    </span>
                  ) : error ? (
                    "جرّب تاني"
                  ) : (
                    "ابعت"
                  )}
                </Primary>
              </Footer>
            </>
          )}

          {step === "done" && (
            <>
              <h1 className="text-2xl font-semibold leading-10">كل إجابة هنا بتتقري.</h1>
              <p className="mt-2 text-pretty leading-8 text-muted">
                شارك اللينك في جروب الدفعة، أو ابعته لأي حد بيمر بنفس الموقف.
              </p>
              <div className="mt-5">
                <ShareLink onPress={sound.click} />
              </div>
              <button
                type="button"
                onClick={again}
                className="h-11 w-full rounded-xl text-sm text-muted transition-colors hover:text-ink"
              >
                عندي حاجة تانية أقولها
              </button>
            </>
          )}
        </div>
      </div>
      {step === "done" && (
        <footer className="mt-auto pt-10 text-center text-[11px] tracking-wide text-muted/60" dir="ltr">
          <span className="bg-[#f3f0eb] px-2">Campus Notes by Omar Bahaa</span>
        </footer>
      )}
    </>
  );
}

/* ---------- small pieces ---------- */

/** Always rendered (empty on the intro, full at the end) so the header never changes height. */
function Progress({ step }: { step: Step }) {
  const current = ORDER.indexOf(step);
  return (
    <div
      role="progressbar"
      aria-label="التقدم"
      aria-valuemin={0}
      aria-valuemax={STEPS.length}
      aria-valuenow={Math.min(current, STEPS.length)}
      aria-valuetext={stepLabel(step)}
      className="mb-4 flex gap-1.5"
    >
      {STEPS.map((s, i) => (
        <span key={s} className="relative h-1 flex-1 overflow-hidden rounded-full bg-line">
          <span
            className="absolute inset-y-0 right-0 rounded-full bg-accent transition-[width] duration-500 ease-out"
            style={{ width: i < current ? "100%" : "0%" }}
          />
        </span>
      ))}
    </div>
  );
}

/** Multi-select. The tick box has a fixed slot, so selecting never reflows the grid. */
function CategoryCards({
  selected,
  onToggle,
}: {
  selected: readonly string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="grid auto-rows-fr grid-cols-2 gap-2.5" role="group" aria-labelledby="category-title">
      {CATEGORIES.map((c) => {
        const active = selected.includes(c);
        return (
          <button
            key={c}
            type="button"
            role="checkbox"
            aria-checked={active}
            onClick={() => onToggle(c)}
            className={`flex min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-[0.92rem] leading-6 ${SPRING} active:translate-y-[1px] ${
              active
                ? "pill-pop border-accent bg-accent-soft font-medium text-accent shadow-[0_2px_0_0_var(--color-accent)] active:shadow-[0_1px_0_0_var(--color-accent)]"
                : "border-line bg-white text-ink shadow-[0_2px_0_0_var(--color-line)] hover:border-ink/25 active:shadow-[0_1px_0_0_var(--color-line)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                active ? "border-accent bg-accent text-paper" : "border-ink/20 bg-paper"
              }`}
            >
              {active && (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
            {c}
          </button>
        );
      })}
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="mb-5 last:mb-0">
      <legend className="mb-2.5 text-[0.95rem] font-medium">{label}</legend>
      {hint && <p className="-mt-1.5 mb-2.5 text-sm text-muted">{hint}</p>}
      {children}
    </fieldset>
  );
}

/** Pass a list as `value` for multi-select. */
function Pills({
  options,
  value,
  onPick,
  isolate,
}: {
  options: readonly string[];
  value: string | readonly string[];
  onPick: (v: string) => void;
  isolate?: boolean;
}) {
  const multi = typeof value !== "string";
  return (
    <div className="flex flex-wrap gap-2" role={multi ? "group" : "radiogroup"}>
      {options.map((o) => {
        const active = multi ? value.includes(o) : value === o;
        return (
          <button
            key={o}
            type="button"
            role={multi ? "checkbox" : "radio"}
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
            {touched ? painLabel(shown) : "حرّك الدايرة"}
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
            <span>جابت آخرها</span>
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
        <span>كل فين وفين</span>
        <span>كل يوم</span>
      </div>
    </div>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="mt-6 flex items-center gap-3">{children}</div>;
}
