import CheckIn from "@/components/CheckIn";
import SoundToggle from "@/components/SoundToggle";

export default function Home() {
  return (
    // Top-aligned on purpose: centring would move the host whenever a step's height changes.
    // The top padding seats the header text between two of the background rules (32px apart).
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-6 pt-[1.875rem] sm:px-5 sm:pt-[3.875rem]">
      <header className="mb-4 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-accent" />
          <span className="text-sm font-semibold tracking-wide" dir="ltr">
            Campus Notes
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted">من غير اسم</span>
          <SoundToggle />
        </div>
      </header>
      <CheckIn />
    </main>
  );
}
