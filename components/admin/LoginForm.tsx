"use client";

import { useActionState } from "react";
import { logIn } from "@/app/admin/actions";

export default function LoginForm() {
  const [error, action, pending] = useActionState(logIn, "");
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 pb-24">
      <div className="mb-6 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-accent" />
        <span className="text-sm font-semibold tracking-wide" dir="ltr">
          Campus Notes
        </span>
      </div>
      <form action={action} className="rounded-2xl border border-line bg-white p-6">
        <h1 className="text-lg font-semibold">لوحة المتابعة</h1>
        <label htmlFor="password" className="mt-5 block text-sm text-muted">
          كلمة السر
        </label>
        <input
          id="password"
          name="password"
          type="password"
          dir="ltr"
          required
          autoFocus
          autoComplete="current-password"
          aria-invalid={error !== ""}
          aria-describedby="login-error"
          className="mt-2 h-12 w-full rounded-xl border border-line bg-paper px-4 outline-none focus:border-accent"
        />
        <p id="login-error" role="alert" className="min-h-7 pt-1.5 text-sm text-danger">
          {!pending && error}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="mt-1 h-12 w-full rounded-xl bg-accent font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        >
          {pending ? "ثواني…" : "دخول"}
        </button>
      </form>
    </div>
  );
}
