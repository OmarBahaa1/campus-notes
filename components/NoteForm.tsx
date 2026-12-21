"use client";

import { useState } from "react";
import { CATEGORIES, FACULTY_MAX, FREQUENCIES, PAIN_MAX, PAIN_MIN } from "@/lib/options";

type Step = "intro" | "category" | "details" | "frequency" | "done";
const STEPS: Step[] = ["category", "details", "frequency"];

export default function NoteForm() {
  const [step, setStep] = useState<Step>("intro");
  const [category, setCategory] = useState("");
  const [pain, setPain] = useState("");
  const [faculty, setFaculty] = useState("");
  const [frequency, setFrequency] = useState<number | null>(null);
  const [website, setWebsite] = useState(""); // honeypot
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const stepIndex = STEPS.indexOf(step);
  const painLength = pain.trim().length;

  function reset() {
    setCategory("");
    setPain("");
    setFaculty("");
    setFrequency(null);
    setError("");
    setCopied(false);
    setStep("category");
  }

  async function submit() {
    if (!category || painLength < PAIN_MIN || !frequency) {
      setError("فيه حاجة ناقصة. ارجع اتأكد من الخطوات اللي فاتت.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          pain_point: pain.trim(),
          faculty: faculty.trim(),
          frequency,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "حصلت مشكلة واحنا بنبعت. جرب تاني كمان شوية.");
        return;
      }
      setStep("done");
    } catch {
      setError("مفيش اتصال بالإنترنت أو السيرفر مش بيرد. اتأكد من النت وجرب تاني.");
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("textarea");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  if (step === "intro") {
    return (
      <section key="intro" className="step-in flex flex-1 flex-col">
        <h1 className="text-[1.75rem] font-semibold leading-snug">
          إيه أكتر حاجة بتضايقك في حياتك الجامعية؟
        </h1>
        <p className="mt-4 leading-8 text-muted">
          حاجة واحدة حقيقية بتحصلك، بتضيع وقتك أو بتعصبك. مش محتاج تكتب اسمك،
          ومش هنسألك عن أي بيانات شخصية.
        </p>
        <p className="mt-2 text-sm text-muted">٣ خطوات، أقل من دقيقة.</p>
        <div className="mt-auto pt-12">
          <PrimaryButton onClick={() => setStep("category")}>يلا نبدأ</PrimaryButton>
        </div>
      </section>
    );
  }

  if (step === "done") {
    return (
      <section key="done" className="step-in flex flex-1 flex-col">
        <div className="mb-6 h-px w-10 bg-accent" />
        <h1 className="text-[1.75rem] font-semibold leading-snug">وصلت. شكراً إنك كتبت.</h1>
        <p className="mt-4 leading-8 text-muted">
          كل ملاحظة بتتقري. لو تعرف حد في الكلية عنده حاجة تانية بتضايقه، ابعتله اللينك.
        </p>
        <div className="mt-auto flex flex-col gap-3 pt-12">
          <PrimaryButton onClick={copyLink}>
            {copied ? "اتنسخ اللينك" : "انسخ اللينك عشان تشاركه"}
          </PrimaryButton>
          <button
            type="button"
            onClick={reset}
            className="h-12 rounded-lg text-sm text-muted transition-colors hover:text-ink"
          >
            عندي حاجة تانية عايز أكتبها
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {copied ? "تم نسخ اللينك" : ""}
        </p>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col">
      <Progress index={stepIndex} />

      {step === "category" && (
        <div key="category" className="step-in">
          <StepTitle n={1}>الموضوع بيخص إيه؟</StepTitle>
          <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label="المجال">
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setCategory(c);
                    setStep("details");
                  }}
                  className={`rounded-full border px-4 py-2.5 text-[0.95rem] transition-colors duration-200 ${
                    active
                      ? "border-accent bg-accent text-paper"
                      : "border-line bg-white text-ink hover:border-ink/30"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === "details" && (
        <div key="details" className="step-in flex flex-1 flex-col">
          <StepTitle n={2}>إيه اللي بيحصل بالظبط وبيضيع وقتك أو بيعصبك؟</StepTitle>
          <label htmlFor="pain" className="sr-only">
            اكتب اللي بيحصل
          </label>
          <textarea
            id="pain"
            autoFocus
            rows={6}
            maxLength={PAIN_MAX}
            value={pain}
            onChange={(e) => setPain(e.target.value)}
            placeholder="مثلاً: كل ترم بقف ساعتين في طابور شؤون الطلبة عشان ورقة واحدة..."
            className="mt-6 w-full resize-none rounded-lg border border-line bg-white p-4 leading-7 outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
          />
          <p className="mt-2 text-xs text-muted">
            {painLength < PAIN_MIN
              ? `اكتب جملة واحدة على الأقل (${PAIN_MIN} حروف أو أكتر)`
              : "كل ما تكون محدد أكتر، كل ما يكون أفيد."}
          </p>

          <label htmlFor="faculty" className="mt-6 block text-sm">
            الجامعة أو الكلية <span className="text-muted">(اختياري)</span>
          </label>
          <input
            id="faculty"
            type="text"
            maxLength={FACULTY_MAX}
            value={faculty}
            onChange={(e) => setFaculty(e.target.value)}
            placeholder="مثلاً: هندسة عين شمس"
            className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-4 outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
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

          <Nav
            onBack={() => setStep("category")}
            onNext={() => setStep("frequency")}
            nextDisabled={painLength < PAIN_MIN}
          />
        </div>
      )}

      {step === "frequency" && (
        <div key="frequency" className="step-in flex flex-1 flex-col">
          <StepTitle n={3}>الموضوع ده بيحصل قد إيه؟</StepTitle>
          <div className="mt-6 grid grid-cols-5 gap-2" role="radiogroup" aria-label="بيحصل قد إيه">
            {FREQUENCIES.map((f) => {
              const active = frequency === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={f.label}
                  onClick={() => setFrequency(f.value)}
                  className={`flex aspect-square items-center justify-center rounded-lg border text-lg font-medium transition-colors duration-200 ${
                    active
                      ? "border-accent bg-accent text-paper"
                      : "border-line bg-white hover:border-ink/30"
                  }`}
                >
                  {f.value.toLocaleString("ar-EG")}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted">
            <span>نادراً</span>
            <span>كل يوم</span>
          </div>
          <p className="mt-4 h-6 text-sm text-accent" aria-live="polite">
            {frequency ? FREQUENCIES[frequency - 1].label : ""}
          </p>

          {error && (
            <p role="alert" className="mt-2 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
              {error}
            </p>
          )}

          <Nav
            onBack={() => {
              setError("");
              setStep("details");
            }}
            onNext={submit}
            nextDisabled={!frequency || loading}
            nextLabel={loading ? "بنبعت..." : "ابعت"}
          />
        </div>
      )}
    </section>
  );
}

function Progress({ index }: { index: number }) {
  return (
    <div className="mb-8 flex gap-1.5" aria-label={`خطوة ${index + 1} من ${STEPS.length}`}>
      {STEPS.map((s, i) => (
        <span
          key={s}
          className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${
            i <= index ? "bg-accent" : "bg-line"
          }`}
        />
      ))}
    </div>
  );
}

function StepTitle({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <>
      <p className="text-xs text-muted">
        {n.toLocaleString("ar-EG")} / {STEPS.length.toLocaleString("ar-EG")}
      </p>
      <h2 className="mt-2 text-xl font-semibold leading-9">{children}</h2>
    </>
  );
}

function PrimaryButton({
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
      className="h-12 w-full rounded-lg bg-ink text-[0.95rem] font-medium text-paper transition-opacity duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Nav({
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "التالي",
}: {
  onBack: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="mt-auto flex gap-3 pt-10">
      <button
        type="button"
        onClick={onBack}
        className="h-12 rounded-lg border border-line px-5 text-sm text-muted transition-colors hover:border-ink/30 hover:text-ink"
      >
        رجوع
      </button>
      <div className="flex-1">
        <PrimaryButton onClick={onNext} disabled={nextDisabled}>
          {nextLabel}
        </PrimaryButton>
      </div>
    </div>
  );
}
