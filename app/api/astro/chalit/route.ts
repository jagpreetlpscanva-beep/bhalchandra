import { NextResponse } from "next/server";
import { requireAuth, readJson } from "@/lib/astro/guard";
import { parseBirth } from "@/lib/astro/input";
import { computeChalit } from "@/lib/astro/chalit";
import { readAstro } from "@/lib/astro/repo";
import type { AstroSettings } from "@/lib/astro/defaults";

export const dynamic = "force-dynamic";

/** POST { dob, tob, place|lat,lon,tzone, system?: "sripati"|"equal" } → Lagna vs Chalit houses */
export async function POST(req: Request) {
  const denied = await requireAuth(); if (denied) return denied;
  const b = await readJson(req);
  const pb = parseBirth(b);
  if (!pb.ok) return NextResponse.json({ error: "invalid_birth", message: pb.message }, { status: 400 });
  try {
    const settings = await readAstro<AstroSettings>("settings");
    const system = b.system === "equal" ? "equal" : b.system === "sripati" ? "sripati" : settings.chalitDefaultSystem;
    return NextResponse.json({ ok: true, place: pb.place, result: computeChalit(pb.birth, system, settings.equalHouseMode) });
  } catch (e) {
    return NextResponse.json({ error: "calc_error", message: (e as Error).message }, { status: 500 });
  }
}
