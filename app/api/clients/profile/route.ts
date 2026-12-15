import { NextResponse } from "next/server";
import { requireAuth, readJson } from "@/lib/astro/guard";
import { newId } from "@/lib/cms";
import { allClientTags, getClientProfile, saveClientProfile, type FamilyMember } from "@/lib/clientProfiles";

export const dynamic = "force-dynamic";

const s = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

function cleanFamily(v: unknown): FamilyMember[] {
  if (!Array.isArray(v)) return [];
  const out: FamilyMember[] = [];
  for (const m of v.slice(0, 30)) {
    if (!m || typeof m !== "object") continue;
    const r = m as Record<string, unknown>;
    const name = s(r.name, 80);
    if (!name) continue;
    const dob = s(r.dob, 10), tob = s(r.tob, 5), gender = s(r.gender, 10);
    out.push({
      id: /^[\w-]{1,40}$/.test(s(r.id, 40)) ? s(r.id, 40) : newId("fam"),
      name, relation: s(r.relation, 30),
      gender: ["पुरुष", "स्त्री", "अन्य"].includes(gender) ? gender : "",
      dob: /^\d{4}-\d{2}-\d{2}$/.test(dob) ? dob : "",
      tob: /^\d{2}:\d{2}$/.test(tob) ? tob : "",
      place: s(r.place, 80), mobile: s(r.mobile, 20), notes: s(r.notes, 300),
    });
  }
  return out;
}
function cleanTags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>(); const out: string[] = [];
  for (const t of v) {
    const x = s(t, 24); if (!x || seen.has(x.toLowerCase())) continue;
    seen.add(x.toLowerCase()); out.push(x);
    if (out.length >= 20) break;
  }
  return out;
}

/** GET ?key= → one client's profile · GET ?tags=1 → { key: tags[] } for the list */
export async function GET(req: Request) {
  const denied = await requireAuth(); if (denied) return denied;
  const url = new URL(req.url);
  try {
    if (url.searchParams.get("tags")) return NextResponse.json({ ok: true, tags: await allClientTags() });
    const key = s(url.searchParams.get("key"), 200);
    if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });
    return NextResponse.json({ ok: true, profile: await getClientProfile(key) });
  } catch (e) {
    return NextResponse.json({ error: "Could not load profile", detail: (e as Error).message }, { status: 500 });
  }
}

/** PUT { key, tags, notes, family } */
export async function PUT(req: Request) {
  const denied = await requireAuth(); if (denied) return denied;
  const b = await readJson(req);
  const key = s(b.key, 200);
  if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });
  try {
    const saved = await saveClientProfile({ key, tags: cleanTags(b.tags), notes: s(b.notes, 5000), family: cleanFamily(b.family), updatedAt: "" });
    return NextResponse.json({ ok: true, profile: saved });
  } catch (e) {
    return NextResponse.json({ error: "Could not save profile", detail: (e as Error).message }, { status: 500 });
  }
}
