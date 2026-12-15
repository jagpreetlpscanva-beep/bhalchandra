import crypto from "crypto";

/**
 * Minimal, dependency-free admin auth. A login checks the password against
 * ADMIN_PASSWORD and issues an HMAC-signed, HttpOnly session cookie. Protected
 * API routes verify the cookie server-side, so the admin and the write API
 * can't be used without logging in.
 */

export const COOKIE_NAME = "tathastu_rx_admin";
export const COOKIE_MAX_AGE = 60 * 60 * 12; // 12 hours

/** Env values pasted into Vercel/.env often carry stray spaces, newlines or wrapping quotes —
 *  that alone makes a correct password "fail". Normalise them once here. */
function clean(v: string | undefined): string {
  let t = (v ?? "").trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) t = t.slice(1, -1).trim();
  return t;
}
function username(): string {
  return clean(process.env.ADMIN_USERNAME);
}
function password(): string {
  return clean(process.env.ADMIN_PASSWORD);
}
function secret(): string {
  // ADMIN_SECRET is preferred. If it was forgotten, derive a signing key from the
  // password so login still works (changing the password then also logs everyone out).
  const s = clean(process.env.ADMIN_SECRET);
  if (s) return s;
  const pw = password();
  return pw ? crypto.createHash("sha256").update(`tathastu-rx-session|${pw}`).digest("hex") : "";
}

export function isAuthConfigured(): boolean {
  return Boolean(username() && password());
}

function safeEqual(input: string, expected: string): boolean {
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function checkCredentials(user: string, pass: string): boolean {
  // evaluate both to keep timing roughly constant
  // username is compared case-insensitively and trimmed (phones auto-capitalise / add spaces)
  const okUser = safeEqual(String(user ?? "").trim().toLowerCase(), username().toLowerCase());
  const okPass = safeEqual(String(pass ?? "").trim(), password());
  return okUser && okPass;
}

export function createToken(): string {
  if (!secret()) throw new Error("ADMIN_SECRET is not configured");
  const payload = String(Date.now() + COOKIE_MAX_AGE * 1000); // expiry ms
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyToken(token?: string | null): boolean {
  if (!token || !secret()) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("hex");
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  const exp = Number(payload);
  return Number.isFinite(exp) && exp > Date.now();
}
