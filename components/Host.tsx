import { HOST_LINES } from "@/lib/host";
import HostAvatar, { type Mood } from "./HostAvatar";

export default function Host({ line, mood, label }: { line: string; mood: Mood; label: string }) {
  return (
    <div className="flex items-end gap-3">
      <HostAvatar mood={mood} size={64} />
      <div className="min-w-0 flex-1 pb-1">
        <p className="mb-1.5 text-xs text-muted">{label}</p>
        {/* Every possible line is stacked, invisible, in the same grid cell, so the
            bubble is always as tall as the longest one at the current width. */}
        <div className="grid items-center rounded-2xl rounded-br-md border border-line bg-paper px-3.5 py-2 text-[0.95rem] leading-7">
          {HOST_LINES.map((l) => (
            <span key={l} aria-hidden="true" className="invisible text-balance col-start-1 row-start-1">
              {l}
            </span>
          ))}
          <p aria-live="polite" className="col-start-1 row-start-1">
            <span key={line} className="host-line block text-balance">
              {line}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
