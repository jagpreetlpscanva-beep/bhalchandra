import { NextResponse } from "next/server";
import { requireAuth, readJson } from "@/lib/astro/guard";
import { parseBirth } from "@/lib/astro/input";
import { computeAnalysis } from "@/lib/astro/analysis";

export const dynamic = "force-dynamic";

/** POST { dob, tob, place|lat,lon,tzone, rahu?: "mean"|"true" } → planets, yogs, doshas, dasha, ashtakvarga, transit */
export async function POST(req: Request) {
  const denied = await requireAuth(); if (denied) return denied;
  const b = await readJson(req);
  const pb = parseBirth(b);
  if (!pb.ok) return NextResponse.json({ error: "invalid_birth", message: pb.message }, { status: 400 });
  try {
    const result = computeAnalysis(pb.birth, b.rahu === "true" ? "true" : "mean");
    return NextResponse.json({ ok: true, place: pb.place, result });
  } catch (e) {
    return NextResponse.json({ error: "calc_error", message: (e as Error).message }, { status: 500 });
  }
}
