import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

/**
 * Public pages ask "is this visitor the admin?" here instead of probing
 * GET /api/admin, so ordinary visitors never get a 401 logged in their
 * console. Answers a boolean only — no data.
 */
export async function GET(req: Request) {
  return NextResponse.json({ admin: await isAdminRequest(req) }, { headers: { "Cache-Control": "no-store" } });
}
