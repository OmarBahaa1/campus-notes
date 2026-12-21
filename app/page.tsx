import CheckIn from "@/components/CheckIn";
import SoundToggle from "@/components/SoundToggle";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-6 sm:px-5 sm:py-10">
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
      <footer className="mt-5 text-center text-[11px] tracking-wide text-muted/60" dir="ltr">
        Built by Omar Bahaa
      </footer>
    </main>
  );
}
