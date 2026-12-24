"use client";

import { useMemo, useState } from "react";
import {
  NO_FILTERS,
  applyFilters,
  parseNotes,
  toCsv,
  universityOptions,
  type CheckInResponse,
  type Filters,
} from "@/lib/admin/responses";
import { FREQUENCIES, painLabel } from "@/lib/options";
import { ar, severity } from "./Charts";

const PAGE = 20;
const FIELD =
  "h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-accent";

const formatTime = (iso: string) =>
  iso
    ? new Date(iso).toLocaleString("ar-EG", {
        timeZone: "Africa/Cairo",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "من غير تاريخ";

function download(responses: CheckInResponse[]) {
  const url = URL.createObjectURL(new Blob([toCsv(responses)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `campus-notes-${new Date().toLocaleDateString("sv-SE")}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Feed({
  responses,
  categories,
}: {
  responses: CheckInResponse[];
  categories: string[];
}) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [limit, setLimit] = useState(PAGE);
  const universities = useMemo(() => universityOptions(responses), [responses]);
  const shown = useMemo(() => applyFilters(responses, filters), [responses, filters]);
  const isFiltered = Object.values(filters).some(Boolean);

  const change = (next: Partial<Filters>) => {
    setFilters({ ...filters, ...next });
    setLimit(PAGE);
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">كلام الطلبة</h2>
          <p className="text-xs text-muted" aria-live="polite">
            {isFiltered
              ? `${ar(shown.length)} من ${ar(responses.length)} رد`
              : `${ar(responses.length)} رد، الأحدث الأول`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => download(shown)}
          disabled={shown.length === 0}
          className="h-11 rounded-xl bg-accent px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
        >
          تصدير CSV
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-[1fr_auto_auto_auto_auto]">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => change({ search: e.target.value })}
          placeholder="دوّر في الكلام…"
          aria-label="دوّر في الكلام"
          className={`${FIELD} col-span-2 lg:col-span-1`}
        />
        <select
          value={filters.category}
          onChange={(e) => change({ category: e.target.value })}
          aria-label="المشكلة"
          className={FIELD}
        >
          <option value="">كل المشاكل</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={filters.university}
          onChange={(e) => change({ university: e.target.value })}
          aria-label="الجامعة"
          className={`${FIELD} lg:max-w-56`}
        >
          <option value="">كل الجامعات</option>
          {universities.map((u) => (
            <option key={u.value} value={u.value}>
              {u.label} ({ar(u.count)})
            </option>
          ))}
        </select>
        <select
          value={filters.minPain}
          onChange={(e) => change({ minPain: Number(e.target.value) })}
          aria-label="أقل درجة ضيق"
          className={FIELD}
        >
          <option value={0}>كل درجات الضيق</option>
          {[4, 6, 8, 9].map((n) => (
            <option key={n} value={n}>
              {ar(n)} أو أكتر
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => change(NO_FILTERS)}
          disabled={!isFiltered}
          className="h-11 rounded-xl px-3 text-sm text-muted hover:text-ink disabled:opacity-40"
        >
          امسح الفلاتر
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-line bg-white py-14 text-center text-sm text-muted">
          {isFiltered ? "مفيش ردود بالفلاتر دي." : "لسه مفيش ردود."}
        </p>
      ) : (
        <ul className="mt-4 grid items-start gap-3 lg:grid-cols-2">
          {shown.slice(0, limit).map((r) => (
            <ResponseCard key={r.row} response={r} />
          ))}
        </ul>
      )}

      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit(limit + PAGE)}
          className="mt-4 h-11 w-full rounded-xl border border-line bg-white text-sm text-muted hover:text-ink"
        >
          وريني أكتر (فاضل {ar(shown.length - limit)})
        </button>
      )}
    </section>
  );
}

function ResponseCard({ response: r }: { response: CheckInResponse }) {
  const notes = parseNotes(r.pain_point);
  // Problems that have their own note already show their badge beside it.
  const unlisted = r.categories.filter((c) => !notes.some((n) => n.category === c));
  const frequency = FREQUENCIES.find((f) => f.value === r.frequency)?.label;
  const student = [r.university, r.faculty_type, r.academic_year, r.age_range && `سن ${r.age_range}`];

  return (
    <li className="min-w-0 rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        {r.pain_score === null ? (
          <span className="text-xs text-muted">من غير درجة</span>
        ) : (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${severity(r.pain_score).badge}`}
          >
            {ar(r.pain_score)}/{ar(10)} · {painLabel(r.pain_score)}
          </span>
        )}
        <time dateTime={r.timestamp || undefined} className="text-xs text-muted">
          {formatTime(r.timestamp)}
        </time>
      </div>

      {unlisted.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {unlisted.map((c) => (
            <CategoryBadge key={c} name={c} />
          ))}
        </div>
      )}

      <div className="mt-4 space-y-4">
        {notes.map((n, i) => (
          <div key={i}>
            {n.category && <CategoryBadge name={n.category} />}
            {n.note && (
              <p dir="auto" className="mt-1.5 break-words leading-relaxed">
                {n.note}
              </p>
            )}
            {n.reasons.length > 0 && (
              <p className="mt-1 text-xs leading-relaxed text-muted">{n.reasons.join(" · ")}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-1 border-t border-line pt-3 text-xs leading-relaxed text-muted">
        <p>{[...r.impacts, frequency && `بتتكرر: ${frequency}`].filter(Boolean).join(" · ")}</p>
        <p className="break-words">{student.filter(Boolean).join(" · ")}</p>
      </div>
    </li>
  );
}

function CategoryBadge({ name }: { name: string }) {
  return (
    <span className="inline-block rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
      {name}
    </span>
  );
}
