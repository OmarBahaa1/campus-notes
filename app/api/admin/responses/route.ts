import { isAdmin } from "@/lib/admin/session";
import { readSheet } from "@/lib/admin/sheet";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  if (!(await isAdmin())) {
    return Response.json({ ok: false, problem: "unauthorized" }, { status: 401, headers });
  }
  const result = await readSheet();
  return Response.json(result, { status: result.ok ? 200 : 502, headers });
}
