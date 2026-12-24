"use server";

import { adminKey, endSession, isPasswordCorrect, startSession } from "@/lib/admin/session";

// Changing the cookie makes Next re-render /admin, which swaps the prompt and the dashboard.

export async function logIn(_error: string, form: FormData): Promise<string> {
  if (!adminKey()) return "ADMIN_DASHBOARD_KEY مش متظبط على السيرفر.";
  const password = form.get("password");
  if (typeof password !== "string" || !isPasswordCorrect(password)) {
    // Slows down guessing.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return "كلمة السر مش صح.";
  }
  await startSession();
  return "";
}

export async function logOut() {
  await endSession();
}
