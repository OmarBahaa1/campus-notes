import NoteForm from "@/components/NoteForm";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pb-10 pt-8 sm:pt-16">
      <header className="mb-10 flex items-center justify-between border-b border-line pb-4">
        <span className="text-sm font-semibold tracking-wide" dir="ltr">
          Campus Notes
        </span>
        <span className="text-xs text-muted">من غير اسم</span>
      </header>
      <NoteForm />
    </main>
  );
}
