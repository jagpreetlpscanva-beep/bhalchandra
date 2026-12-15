import { NextResponse } from "next/server";
import { requireAuth, readJson } from "@/lib/astro/guard";
import { parseBirth } from "@/lib/astro/input";
import { computeKpChart, houseSignificators, planetSignifications, rulingPlanets, evaluateEvents } from "@/lib/astro/kp";
import { readAstro } from "@/lib/astro/repo";
import type { AstroSettings, KpEventRule } from "@/lib/astro/defaults";

export const dynamic = "force-dynamic";

/**
 * POST { dob, tob, place|lat,lon,tzone, rahu?: "mean"|"true", rulingAt?: "YYYY-MM-DDTHH:MM" (local, default now) }
 */
export async function POST(req: Request) {
  const denied = await requireAuth(); if (denied) return denied;
  const b = await readJson(req);
  const pb = parseBirth(b);
  if (!pb.ok) return NextResponse.json({ error: "invalid_birth", message: pb.message }, { status: 400 });
  try {
    const [settings, events] = await Promise.all([readAstro<AstroSettings>("settings"), readAstro<KpEventRule[]>("kpEvents")]);
    const rahu = b.rahu === "true" ? "true" : b.rahu === "mean" ? "mean" : settings.kpDefaultRahu;
    const chart = computeKpChart(pb.birth, rahu);

    // ruling planets: for the given local moment (default: now) at the birth place
    const tz = pb.birth.tzone;
    let at = new Date();
    const m = String(b.rulingAt || "").match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if (m) at = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - tz * 3600 * 1000);
    const ruling = rulingPlanets(at, pb.birth.lat, pb.birth.lon, tz, rahu);

    return NextResponse.json({
      ok: true, place: pb.place, chart,
      significators: houseSignificators(chart),
      significations: planetSignifications(chart),
      ruling,
      events: evaluateEvents(chart, events, settings.kpLevelWeights),
    });
  } catch (e) {
    return NextResponse.json({ error: "calc_error", message: (e as Error).message }, { status: 500 });
  }
}
