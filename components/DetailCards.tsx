import { useRef } from "react";
import { NOTE_PROMPTS } from "@/lib/host";
import { EMPTY_DETAIL, NOTE_MAX, REASONS, type Detail } from "@/lib/options";
import { SPRING } from "./Buttons";

const EXPAND_MS = 260; // keep in sync with .detail-panel in globals.css

/**
 * One card per picked problem, exactly one open. Every panel has the same height
 * (four equal chips + a two-line note), so switching cards never moves what's below.
 */
export default function DetailCards({
  problems,
  open,
  details,
  onOpen,
  onToggleReason,
  onNote,
}: {
  problems: readonly string[];
  open: string;
  details: Record<string, Detail>;
  onOpen: (problem: string) => void;
  onToggleReason: (problem: string, reason: string) => void;
  onNote: (problem: string, note: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);

  function openCard(problem: string, index: number) {
    if (problem === open) return;
    onOpen(problem);
    // On short screens the card above collapsing can pull this one out of view.
    setTimeout(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      list.current?.children[index]?.scrollIntoView({
        block: "nearest",
        behavior: calm ? "auto" : "smooth",
      });
    }, EXPAND_MS + 20);
  }

  return (
    <div ref={list} className="space-y-2.5">
      {problems.map((problem, i) => {
        const active = problem === open;
        const { reasons, note } = details[problem] ?? EMPTY_DETAIL;
        const summary = [...reasons, note.trim()].filter(Boolean).join("، ");
        return (
          <section
            key={problem}
            className={`scroll-my-3 overflow-hidden rounded-xl border transition-colors ${
              active ? "border-accent/50 bg-white" : "border-line bg-paper/50"
            }`}
          >
            <h3>
              <button
                type="button"
                id={`detail-tab-${i}`}
                aria-expanded={active}
                aria-controls={`detail-panel-${i}`}
                onClick={() => openCard(problem, i)}
                className="flex h-12 w-full items-center gap-2.5 px-3.5 text-start focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full transition-colors ${summary ? "bg-accent" : "bg-ink/15"}`}
                />
                <span className="shrink-0 text-[0.95rem] font-medium">{problem}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-muted">
                  {!active && summary}
                </span>
                {problems.length > 1 && (
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={`shrink-0 text-muted transition-transform duration-200 ${active ? "rotate-180" : ""}`}
                  >
                    <path d="M6 9.5l6 6 6-6" />
                  </svg>
                )}
              </button>
            </h3>
            <div
              id={`detail-panel-${i}`}
              role="region"
              aria-labelledby={`detail-tab-${i}`}
              inert={!active}
              className={`detail-panel ${active ? "is-open" : ""}`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="px-3.5 pb-3.5 pt-1">
                  <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby={`detail-tab-${i}`}>
                    {REASONS[problem].map((r) => {
                      const on = reasons.includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => onToggleReason(problem, r)}
                          className={`h-12 rounded-lg border px-2 text-[0.85rem] leading-5 ${SPRING} active:translate-y-[1px] ${
                            on
                              ? "pill-pop border-accent bg-accent text-paper shadow-[0_2px_0_0_#2A4038]"
                              : "border-line bg-white text-ink shadow-[0_2px_0_0_var(--color-line)] hover:border-ink/25"
                          }`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                  {/* 16px text so iOS doesn't zoom in on focus */}
                  <textarea
                    rows={2}
                    maxLength={NOTE_MAX}
                    value={note}
                    onChange={(e) => onNote(problem, e.target.value)}
                    aria-label={`${problem}: ${NOTE_PROMPTS[problem]} (مش لازم)`}
                    placeholder={NOTE_PROMPTS[problem]}
                    className="mt-3 block w-full resize-none rounded-lg border border-line bg-paper/60 px-3 py-2 text-base leading-7 outline-none transition-colors placeholder:text-[0.9rem] placeholder:text-muted/80 focus:border-accent focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
