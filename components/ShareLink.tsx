"use client";

import { useRef, useState } from "react";
import { copyText } from "@/lib/clipboard";
import { Primary } from "./Buttons";

type Status = "idle" | "copied" | "failed";

/** Only rendered on the final step, after hydration, so `window` is available. */
export default function ShareLink({ onPress }: { onPress: () => void }) {
  const url = window.location.origin;
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [status, setStatus] = useState<Status>("idle");

  function selectUrl() {
    input.current?.focus({ preventScroll: true });
    input.current?.setSelectionRange(0, url.length);
  }

  async function copy() {
    onPress();
    clearTimeout(timer.current);
    if (await copyText(url)) {
      setStatus("copied");
      timer.current = setTimeout(() => setStatus("idle"), 2500);
    } else {
      setStatus("failed");
      selectUrl(); // one long-press away from copying by hand
    }
  }

  return (
    <div>
      <input
        ref={input}
        type="text"
        readOnly
        dir="ltr"
        value={url}
        aria-label="لينك Campus Notes"
        onClick={selectUrl}
        className="mb-3 h-12 w-full select-all text-ellipsis rounded-xl border border-line bg-paper/60 px-4 text-center text-base outline-none transition-colors focus:border-accent focus:bg-white"
      />
      <Primary onClick={copy}>
        <span className="flex items-center justify-center gap-2.5">
          <CopyIcon done={status === "copied"} />
          {status === "copied" ? "اتنسخ" : "انسخ اللينك"}
        </span>
      </Primary>
      {/* Height is reserved so the message doesn't push anything. */}
      <p role="status" className="mt-2.5 min-h-12 text-balance text-center text-sm leading-6 text-danger">
        {status === "failed" && "النسخ مش شغال من هنا. اللينك متعلّم عليه فوق، انسخه بإيدك."}
        {status === "copied" && <span className="sr-only">اللينك اتنسخ</span>}
      </p>
    </div>
  );
}

function CopyIcon({ done }: { done: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {done ? (
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      ) : (
        <>
          <rect x="9" y="9" width="11" height="11" rx="2.5" />
          <path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5" />
        </>
      )}
    </svg>
  );
}
