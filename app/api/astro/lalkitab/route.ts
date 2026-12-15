import { NextResponse } from "next/server";
import { requireAuth, readJson } from "@/lib/astro/guard";
import { parseBirth } from "@/lib/astro/input";
import { computeVarshphal } from "@/lib/astro/lalkitab";
import { readAstro } from "@/lib/astro/repo";
import type { AstroSettings, LkAgeRow, LkRule } from "@/lib/astro/defaults";

export const dynamic = "force-dynamic";

/** POST { dob, tob, place|lat,lon,tzone, age: 1..90, includeDraft?: boolean } */
export async function POST(req: Request) {
  const denied = await requireAuth(); if (denied) return denied;
  const b = await readJson(req);
  const pb = parseBirth(b);
  if (!pb.ok) return NextResponse.json({ error: "invalid_birth", message: pb.message }, { status: 400 });
  try {
    const [settings, ageMap, rules] = await Promise.all([
      readAstro<AstroSettings>("settings"), readAstro<LkAgeRow[]>("lkAgeMap"), readAstro<LkRule[]>("lkRules"),
    ]);
    const age = Math.round(Number(b.age));
    if (!Number.isFinite(age) || age < settings.lkMinAge || age > settings.lkMaxAge) {
      return NextResponse.json({ error: "invalid_age", message: `Age must be ${settings.lkMinAge}–${settings.lkMaxAge}.` }, { status: 400 });
    }
    const includeDraft = typeof b.includeDraft === "boolean" ? b.includeDraft : settings.lkShowDraftByDefault;
    return NextResponse.json({ ok: true, place: pb.place, includeDraft, result: computeVarshphal(pb.birth, age, ageMap, rules, includeDraft) });
  } catch (e) {
    return NextResponse.json({ error: "calc_error", message: (e as Error).message }, { status: 500 });
  }
}
