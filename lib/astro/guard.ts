import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME, verifyToken } from "../auth";

/** Same HttpOnly admin-session check the prescription pad uses. Returns a 401 response or null. */
export async function requireAuth(): Promise<NextResponse | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifyToken(token) ? null : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try { const b = await req.json(); return b && typeof b === "object" ? b : {}; } catch { return {}; }
}
