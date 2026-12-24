import { painLabel } from "@/lib/options";
import type { Count } from "@/lib/admin/responses";

export const ar = (n: number, digits = 0) =>
  n.toLocaleString("ar-EG", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const percent = (count: number, total: number) =>
  (total ? count / total : 0).toLocaleString("ar-EG", { style: "percent" });

/** Severity bands match the slider in the public form: 1–3, 4–7, 8–10. */
export function severity(score: number) {
  if (score <= 3) return { fill: "#1F855A", badge: "bg-[#E8F1EB] text-[#245C46]" };
  if (score <= 7) return { fill: "#C4841A", badge: "bg-[#FAF0DC] text-[#7A4E08]" };
  return { fill: "#A83E2A", badge: "bg-[#F8E7E2] text-[#8C2F1E]" };
}

export function Card({
  title,
  hint,
  className = "",
  children,
}: {
  title: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 sm:p-6 ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Horizontal bars. Every value is printed, so nothing depends on hover. */
export function BarList({
  rows,
  total,
  max,
  color,
}: {
  rows: Count[];
  total: number;
  max: number;
  color: string;
}) {
  return (
    <ul className="space-y-1">
      {rows.map(({ label, count }) => (
        <li key={label} className="-mx-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-paper">
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span>{label}</span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold">{ar(count)}</span>
              <span className="ms-2 inline-block min-w-9 text-end text-xs text-muted">
                {percent(count, total)}
              </span>
            </span>
          </div>
          <div className="h-2.5 rounded-e bg-[#F1EFE9]" aria-hidden>
            <div
              className="h-full rounded-e transition-[width] duration-500"
              style={{ width: `${max ? (count / max) * 100 : 0}%`, backgroundColor: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PainColumns({ scores }: { scores: { score: number; count: number }[] }) {
  const max = Math.max(...scores.map((s) => s.count));
  const total = scores.reduce((sum, s) => sum + s.count, 0);
  return (
    <>
      <ol className="flex border-b border-line">
        {scores.map(({ score, count }) => (
          <li
            key={score}
            tabIndex={0}
            aria-label={`${ar(score)} من ${ar(10)}، ${painLabel(score)}: ${ar(count)} رد، ${percent(count, total)}`}
            className="group relative flex h-40 flex-1 flex-col items-center justify-end rounded-t-lg outline-none hover:bg-paper focus-visible:bg-paper"
          >
            <span className="mb-1 text-xs tabular-nums text-muted">{count > 0 && ar(count)}</span>
            <span
              className="w-3/5 max-w-6 rounded-t transition-[height] duration-500"
              style={{
                height: `${max ? (count / max) * 80 : 0}%`,
                backgroundColor: severity(score).fill,
              }}
            />
            <span
              className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-paper group-hover:block group-focus-visible:block ${
                score <= 2 ? "start-0" : score >= 9 ? "end-0" : ""
              }`}
            >
              <b className="font-semibold">{percent(count, total)}</b> {painLabel(score)}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex pt-2 text-xs tabular-nums text-muted" aria-hidden>
        {scores.map(({ score }) => (
          <span key={score} className="flex-1 text-center">
            {ar(score)}
          </span>
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {[
          { from: 1, to: 3, name: "خفيفة" },
          { from: 4, to: 7, name: "متوسطة" },
          { from: 8, to: 10, name: "شديدة" },
        ].map(({ from, to, name }) => (
          <li key={from} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: severity(from).fill }}
            />
            {name} ({ar(from)}–{ar(to)})
          </li>
        ))}
      </ul>
    </>
  );
}
