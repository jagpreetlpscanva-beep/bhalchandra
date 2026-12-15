import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";
import { newId } from "@/lib/cms";
import {
  addConsultation,
  updateConsultation,
  consultationsByMobile,
  searchConsultations,
  consultationsToday,
  consultationsByDate,
  deleteConsultation,
  getConsultation,
  readConsultations,
  type Consultation,
} from "@/lib/prescriptions";

export const dynamic = "force-dynamic";

async function requireAuth() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifyToken(token);
}

/** POST — save a consultation (append-only). No admin login needed. */
export async function POST(req: Request) {
  if (!(await requireAuth())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let b: Partial<Consultation> = {};
  try {
    b = await req.json();
  } catch {
    /* ignore */
  }
  if (!b.patientName) {
    return NextResponse.json({ error: "Patient name is required" }, { status: 400 });
  }

  const c: Consultation = {
    id: newId("rx"),
    patientName: String(b.patientName).trim(),
    mobile: String(b.mobile ?? "").trim(),
    gender: String(b.gender || ""),
    dob: String(b.dob || ""),
    tob: String(b.tob || ""),
    place: String(b.place || ""),
    astrologer: String(b.astrologer || "Vedic Divine Astro"),
    mahadasha: String(b.mahadasha || ""),
    antardasha: String(b.antardasha || ""),
    pratyantar: String(b.pratyantar || ""),
    dosha: String(b.dosha || ""),
    yog: String(b.yog || ""),
    kundali: b.kundali ?? null,
    rows: Array.isArray(b.rows) ? b.rows : [],
    gemstones: Array.isArray(b.gemstones) ? b.gemstones : [],
    anushthan: Array.isArray(b.anushthan) ? b.anushthan : [],
    notes: String(b.notes || ""),
    createdAt: new Date().toISOString(),
  };

  try {
    await addConsultation(c);
  } catch (err) {
    console.error("[api/prescriptions] save failed:", err);
    const detail = err instanceof Error ? err.message : "Unknown database error";
    const tlsHint = /SSL alert number 80|tlsv1 alert internal error|TLS handshake/i.test(detail)
      ? " MongoDB TLS handshake failed. Check that MONGODB_URI is the current Atlas Driver connection string, the Atlas cluster is running, the database user/password are correct (URL-encode special characters), and the Vercel deployment's outbound network can reach the cluster. Do not enable insecure TLS in production."
      : "";
    return NextResponse.json({ error: "Could not save consultation", detail: `${detail}${tlsHint}` }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: c.id });
}

/** PUT ?id= — update an already-saved consultation in place (no duplicate created). */
export async function PUT(req: Request) {
  if (!(await requireAuth())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  let b: Partial<Consultation> = {};
  try {
    b = await req.json();
  } catch {
    /* ignore */
  }
  if (!b.patientName) {
    return NextResponse.json({ error: "Patient name is required" }, { status: 400 });
  }

  const patch: Partial<Consultation> = {
    patientName: String(b.patientName).trim(),
    mobile: String(b.mobile ?? "").trim(),
    gender: String(b.gender || ""),
    dob: String(b.dob || ""),
    tob: String(b.tob || ""),
    place: String(b.place || ""),
    astrologer: String(b.astrologer || "Vedic Divine Astro"),
    mahadasha: String(b.mahadasha || ""),
    antardasha: String(b.antardasha || ""),
    pratyantar: String(b.pratyantar || ""),
    dosha: String(b.dosha || ""),
    yog: String(b.yog || ""),
    kundali: b.kundali ?? null,
    rows: Array.isArray(b.rows) ? b.rows : [],
    gemstones: Array.isArray(b.gemstones) ? b.gemstones : [],
    anushthan: Array.isArray(b.anushthan) ? b.anushthan : [],
    notes: String(b.notes || ""),
  };

  try {
    const ok = await updateConsultation(id, patch);
    if (!ok) return NextResponse.json({ error: "Consultation not found" }, { status: 404 });
  } catch (err) {
    console.error("[api/prescriptions] update failed:", err);
    return NextResponse.json({ error: "Could not update consultation", detail: err instanceof Error ? err.message : "Unknown database error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id });
}

/** GET ?id= | ?q=name-or-mobile | ?mobile= | ?today=1 — patient history. */
export async function GET(req: Request) {
  if (!(await requireAuth())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const q = url.searchParams.get("q");
  const mobile = url.searchParams.get("mobile");
  const today = url.searchParams.get("today");
  const all = url.searchParams.get("all");
  const date = url.searchParams.get("date");
  if (id) return NextResponse.json({ ok: true, consultation: await getConsultation(id) });
  if (today) return NextResponse.json({ ok: true, consultations: await consultationsToday() });
  if (date) return NextResponse.json({ ok: true, consultations: await consultationsByDate(date) });
  if (all) return NextResponse.json({ ok: true, consultations: (await readConsultations()).slice(0, 500) });
  if (q) return NextResponse.json({ ok: true, consultations: await searchConsultations(q) });
  if (mobile) return NextResponse.json({ ok: true, consultations: await consultationsByMobile(mobile) });
  return NextResponse.json({ error: "Provide id, q, mobile, today, date or all" }, { status: 400 });
}

/** DELETE ?id= — remove a consultation. */
export async function DELETE(req: Request) {
  if (!(await requireAuth())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ok = await deleteConsultation(id);
  return NextResponse.json({ ok });
}
