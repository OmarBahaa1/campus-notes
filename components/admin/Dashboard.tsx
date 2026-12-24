"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { logOut } from "@/app/admin/actions";
import { summarize, type CheckInResponse } from "@/lib/admin/responses";
import type { SheetProblem } from "@/lib/admin/sheet";
import { FREQUENCIES, painLabel } from "@/lib/options";
import { BarList, Card, PainColumns, ar, percent } from "./Charts";
import Feed from "./Feed";

const POLL_MS = 30_000;
const GREEN = "#3D5A50";
const AMBER = "#C4841A";

const PROBLEMS: Record<SheetProblem, string> = {
  not_configured: "GOOGLE_SHEET_WEBHOOK_URL أو ADMIN_DASHBOARD_KEY ناقص على السيرفر.",
  needs_redeploy:
    "السكريبت في Google Sheets لسه النسخة القديمة. حط Code.gs الجديد واعمل Deploy لنسخة جديدة.",
  key_mismatch:
    "ADMIN_DASHBOARD_KEY في Script Properties ناقص أو مش زي اللي على السيرفر.",
  unreachable: "معرفناش نوصل لـ Google Sheets دلوقتي. هنجرّب تاني لوحدنا.",
};

export default function Dashboard() {
  const [responses, setResponses] = useState<CheckInResponse[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [problem, setProblem] = useState<SheetProblem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const inFlight = useRef<Promise<void> | null>(null);

  /** One request at a time: a click during a silent refresh waits for that one. */
  const load = useCallback(() => {
    inFlight.current ??= (async () => {
      try {
        const res = await fetch("/api/admin/responses", {
          cache: "no-store",
          signal: AbortSignal.timeout(30_000),
        });
        if (res.status === 401) {
          window.location.reload(); // session ended: back to the password prompt
          return;
        }
        const body = await res.json();
        if (body.ok) {
          setResponses(body.responses);
          setUpdatedAt(new Date());
          setProblem(null);
        } else {
          setProblem(body.problem in PROBLEMS ? body.problem : "unreachable");
        }
      } catch {
        setProblem("unreachable");
      } finally {
        inFlight.current = null;
      }
    })();
    return inFlight.current;
  }, []);

  useEffect(() => {
    // A hidden tab stops asking, and catches up as soon as it is shown again.
    const refresh = () => {
      if (!document.hidden) void load();
    };
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-accent">
            <bdi>Campus Notes</bdi>
          </p>
          <h1 className="text-2xl font-semibold">لوحة المتابعة</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LiveStatus updatedAt={updatedAt} failing={problem !== null} />
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="h-10 min-w-24 rounded-xl border border-line bg-white px-4 text-sm font-medium transition-colors hover:border-accent disabled:text-muted"
          >
            {refreshing ? "بيحدّث…" : "تحديث"}
          </button>
          <form action={logOut}>
            <button type="submit" className="h-10 px-2 text-sm text-muted hover:text-ink">
              خروج
            </button>
          </form>
        </div>
      </header>

      {problem && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-[#EBD3A6] bg-[#FAF0DC] px-4 py-3 text-sm text-[#7A4E08]"
        >
          {PROBLEMS[problem]}
          {responses && " الأرقام اللي تحت من آخر تحديث نجح."}
        </p>
      )}

      {responses ? <Overview responses={responses} /> : !problem && <Loading />}
    </div>
  );
}

function LiveStatus({ updatedAt, failing }: { updatedAt: Date | null; failing: boolean }) {
  const color = failing ? "bg-[#C4841A]" : "bg-[#1F855A]";
  return (
    <p className="me-2 flex items-center gap-2 text-xs text-muted">
      <span className="relative flex h-2 w-2" aria-hidden>
        {!failing && (
          <span
            className={`absolute h-full w-full animate-ping rounded-full opacity-60 motion-reduce:hidden ${color}`}
          />
        )}
        <span className={`relative h-2 w-2 rounded-full ${color}`} />
      </span>
      <span className="tabular-nums">
        آخر تحديث: {updatedAt ? updatedAt.toLocaleTimeString("ar-EG") : "—"}
      </span>
    </p>
  );
}

function Loading() {
  return (
    <div role="status" className="mt-6">
      <span className="sr-only">بنجيب الردود…</span>
      <div className="grid animate-pulse grid-cols-2 gap-3 motion-reduce:animate-none lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-2xl border border-line bg-white" />
        ))}
        <div className="col-span-2 h-96 rounded-2xl border border-line bg-white" />
        <div className="col-span-2 h-96 rounded-2xl border border-line bg-white" />
      </div>
    </div>
  );
}

function Overview({ responses }: { responses: CheckInResponse[] }) {
  const s = useMemo(() => summarize(responses), [responses]);
  const impactMax = Math.max(
    ...[...s.durations, ...s.effects, ...s.otherImpacts].map((c) => c.count),
  );
  const [top, ...tied] = s.topCategories;
  const often = FREQUENCIES.find((f) => f.value === Math.round(s.avgFrequency ?? 0));

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="إجمالي الردود" value={ar(s.total)} />
        <Kpi
          label="متوسط شدة الضيق"
          value={s.avgPain === null ? "—" : ar(s.avgPain, 1)}
          unit={`/ ${ar(10)}`}
          note={s.avgPain === null ? "" : painLabel(Math.round(s.avgPain))}
        />
        <Kpi
          label="متوسط التكرار"
          value={s.avgFrequency === null ? "—" : ar(s.avgFrequency, 1)}
          unit={`/ ${ar(5)}`}
          note={often ? `أقرب لـ "${often.label}"` : ""}
        />
        <Kpi
          label="أعلى مشكلة متكررة"
          value={top?.label ?? "—"}
          isText
          note={
            !top
              ? ""
              : tied.length
                ? `متعادلة مع ${tied.map((t) => t.label).join(" و")}`
                : `${percent(top.count, s.total)} من الردود`
          }
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card
          title="المشاكل"
          hint="الطالب ممكن يختار أكتر من مشكلة، فالنسب بتعدي ١٠٠٪"
        >
          <BarList rows={s.categories} total={s.total} max={s.categories[0].count} color={GREEN} />
        </Card>
        <Card title="الوقت والتأثير" hint="مدة واحدة بالكتير لكل رد، ومعاها أي تأثير">
          <div className="space-y-5">
            <ImpactGroup title="بياخد وقت قد إيه" rows={s.durations} total={s.total} max={impactMax} />
            <ImpactGroup title="بيأثر إزاي" rows={s.effects} total={s.total} max={impactMax} />
            {s.otherImpacts.length > 0 && (
              <ImpactGroup
                title="إجابات قديمة (في الأسبوع)"
                rows={s.otherImpacts}
                total={s.total}
                max={impactMax}
              />
            )}
          </div>
        </Card>
        <Card title="توزيع شدة الضيق" hint="عدد الردود لكل درجة من ١ لـ ١٠" className="lg:col-span-2">
          <PainColumns scores={s.painScores} />
        </Card>
      </div>

      <div className="mt-10">
        <Feed responses={responses} categories={s.categories.map((c) => c.label)} />
      </div>
    </>
  );
}

function ImpactGroup(props: {
  title: string;
  rows: { label: string; count: number }[];
  total: number;
  max: number;
}) {
  const { title, ...bars } = props;
  return (
    <div>
      <h3 className="mb-1 text-xs font-medium text-muted">{title}</h3>
      <BarList {...bars} color={AMBER} />
    </div>
  );
}

function Kpi({
  label,
  value,
  unit,
  note,
  isText,
}: {
  label: string;
  value: string;
  unit?: string;
  note?: string;
  isText?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-white p-4 sm:p-5">
      <p className="text-xs text-muted sm:text-sm">{label}</p>
      <p
        className={`mt-2 font-semibold ${isText ? "text-lg leading-snug sm:text-xl" : "text-3xl sm:text-4xl"}`}
      >
        {value}
        {unit && <span className="ms-1.5 text-sm font-normal text-muted">{unit}</span>}
      </p>
      {note && <p className="mt-auto pt-2 text-xs text-muted">{note}</p>}
    </div>
  );
}
