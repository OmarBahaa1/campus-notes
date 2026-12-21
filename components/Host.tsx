import { HOST_NAME } from "@/lib/host";
import HostAvatar, { type Mood } from "./HostAvatar";

export default function Host({ line, mood }: { line: string; mood: Mood }) {
  return (
    <div className="flex items-end gap-3">
      <HostAvatar mood={mood} size={64} />
      <div className="min-w-0 flex-1 pb-1">
        <p className="mb-1.5 text-xs text-muted">{HOST_NAME}</p>
        <p
          key={line}
          aria-live="polite"
          className="host-line relative rounded-2xl rounded-br-md border border-line bg-paper px-3.5 py-2 text-[0.95rem] leading-7"
        >
          {line}
        </p>
      </div>
    </div>
  );
}
