import "server-only";
import { adminKey, sign } from "./session";
import { toResponse, type CheckInResponse } from "./responses";

export type SheetProblem = "not_configured" | "needs_redeploy" | "key_mismatch" | "unreachable";
export type SheetResult =
  | { ok: true; responses: CheckInResponse[] }
  | { ok: false; problem: SheetProblem };

/**
 * Reads every row through the Apps Script's doGet. The request carries a signature that
 * expires after a few minutes, never the key itself, because URLs end up in logs.
 */
export async function readSheet(): Promise<SheetResult> {
  const webhook = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const key = adminKey();
  if (!webhook || !key) return { ok: false, problem: "not_configured" };

  try {
    const ts = String(Date.now());
    const url = new URL(webhook);
    url.searchParams.set("action", "read");
    url.searchParams.set("ts", ts);
    url.searchParams.set("sig", sign(`read:${ts}`, key));

    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    const text = await res.text();
    let body: { ok?: boolean; error?: string; columns?: string[]; rows?: unknown[][] };
    try {
      body = JSON.parse(text);
    } catch {
      console.error("Sheet read returned non-JSON", res.status);
      return { ok: false, problem: "unreachable" };
    }
    if (body.error === "unauthorized") return { ok: false, problem: "key_mismatch" };
    // The old script ignores the parameters and answers with its status message.
    if (body.ok && !Array.isArray(body.rows)) return { ok: false, problem: "needs_redeploy" };
    if (!res.ok || !body.ok || !body.rows || !body.columns) {
      console.error("Sheet read failed", res.status, body.error);
      return { ok: false, problem: "unreachable" };
    }

    const { columns, rows } = body;
    const responses = rows.map((row) =>
      toResponse(Object.fromEntries(columns.map((name, i) => [name, row[i]]))),
    );
    return { ok: true, responses: responses.reverse() }; // newest first
  } catch (err) {
    // Only the error's name: its message can contain the private URL.
    console.error("Sheet read error", err instanceof Error ? err.name : "unknown");
    return { ok: false, problem: "unreachable" };
  }
}
