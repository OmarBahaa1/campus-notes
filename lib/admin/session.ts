import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const COOKIE = "cn_admin";
const MAX_AGE_S = 7 * 24 * 60 * 60;
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

export const adminKey = () => process.env.ADMIN_DASHBOARD_KEY?.trim() ?? "";

export const sign = (message: string, key: string) =>
  createHmac("sha256", key).update(message, "utf8").digest("hex");

/** Constant-time comparison. Hashing first makes the lengths equal, so length leaks nothing. */
function same(a: string, b: string) {
  const digest = (s: string) => createHash("sha256").update(s, "utf8").digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function isPasswordCorrect(password: string) {
  const key = adminKey();
  return key !== "" && same(password.trim(), key);
}

/** The cookie holds only an expiry and its signature. Changing the key signs everyone out. */
export async function startSession() {
  const expires = String(Date.now() + MAX_AGE_S * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(`session:${expires}`, adminKey())}`, {
    ...COOKIE_OPTIONS,
    maxAge: MAX_AGE_S,
  });
}

export async function endSession() {
  // Same options as when it was set: browsers can ignore a removal that drops Secure.
  (await cookies()).set(COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

export async function isAdmin(): Promise<boolean> {
  await connection(); // the expiry check needs the real request time, not a prerender's
  const value = (await cookies()).get(COOKIE)?.value;
  const key = adminKey();
  if (!value || !key) return false;
  const [expires, signature = ""] = value.split(".");
  return same(signature, sign(`session:${expires}`, key)) && Number(expires) > Date.now();
}
