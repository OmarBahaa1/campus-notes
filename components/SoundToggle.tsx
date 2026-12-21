"use client";

import { useSound } from "@/lib/useSound";

export default function SoundToggle() {
  const { muted, toggleMuted } = useSound();
  return (
    <button
      type="button"
      onClick={toggleMuted}
      aria-pressed={!muted}
      aria-label={muted ? "شغّل الصوت" : "اقفل الصوت"}
      title={muted ? "شغّل الصوت" : "اقفل الصوت"}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-muted shadow-[0_2px_0_0_var(--color-line)] transition-[transform,box-shadow,color] duration-150 hover:text-ink active:translate-y-[1px] active:shadow-[0_1px_0_0_var(--color-line)]"
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {muted ? (
          <path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5" />
        ) : (
          <>
            <path d="M15.6 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18.2 6.8a7.4 7.4 0 0 1 0 10.4" />
          </>
        )}
      </svg>
    </button>
  );
}
