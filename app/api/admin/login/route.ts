import { NextResponse } from "next/server";
import { checkCredentials, createToken, COOKIE_NAME, COOKIE_MAX_AGE, isAuthConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: "Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD (and ADMIN_SECRET) in Vercel Environment Variables, then redeploy." }, { status: 503 });
  }
  let body: { username?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* ignore */
  }
  if (!body.username || !body.password || !checkCredentials(body.username, body.password)) {
    return NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });
  }
  // `secure` cookies are silently DROPPED by browsers on plain http (e.g. `next start`
  // on localhost or a LAN IP) — which looks like "login works but nothing happens".
  // So only mark the cookie secure when the request really came in over https.
  const proto = (req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "")).split(",")[0].trim();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, createToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    secure: proto === "https",
  });
  return res;
}
