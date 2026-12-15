import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/astro/guard";
import { readAstro, writeAstro } from "@/lib/astro/repo";
import { parseCsv, toCsv, AGEMAP_HEADERS, LKRULE_HEADERS } from "@/lib/astro/csv";
import { sanitizeAgeMap, sanitizeLkRules } from "@/lib/astro/validate";
import type { LkAgeRow, LkRule } from "@/lib/astro/defaults";

export const dynamic = "force-dynamic";

const CFG = {
  lkAgeMap: { headers: AGEMAP_HEADERS, file: "lalkitab-age-map.csv" },
  lkRules: { headers: LKRULE_HEADERS, file: "lalkitab-rules.csv" },
} as const;
type K = keyof typeof CFG;
const isK = (k: string): k is K => k in CFG;

/** GET → CSV download of the collection (UTF-8 with BOM so Excel shows Hindi correctly). */
export async function GET(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const denied = await requireAuth(); if (denied) return denied;
  const { key } = await ctx.params;
  if (!isK(key)) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
  const rows = await readAstro<unknown[]>(key);
  const csv = "﻿" + toCsv([...CFG[key].headers], rows as Record<string, unknown>[]);
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${CFG[key].file}"`, "Cache-Control": "no-store" },
  });
}

/**
 * POST text/csv body → import. ?mode=replace (default) | merge (by age / by id).
 * All-or-nothing: any invalid row rejects the whole file with the row number.
 */
export async function POST(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const denied = await requireAuth(); if (denied) return denied;
  const { key } = await ctx.params;
  if (!isK(key)) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
  const merge = new URL(req.url).searchParams.get("mode") === "merge";
  try {
    const text = await req.text();
    if (text.length > 2_000_000) throw new Error("CSV too large (max 2 MB)");
    const parsed = parseCsv(text);
    if (!parsed.length) throw new Error("CSV has no data rows");
    const cols = Object.keys(parsed[0]);
    const ok = key === "lkAgeMap" ? cols.includes("age") && (cols.includes("lagnaHouse") || cols.includes("house")) : cols.includes("planet");
    if (!ok) throw new Error(`CSV header must include: ${CFG[key].headers.join(", ")}`);

    let next: unknown[];
    if (key === "lkAgeMap") {
      const incoming = sanitizeAgeMap(parsed);
      if (merge) {
        const cur = await readAstro<LkAgeRow[]>("lkAgeMap");
        const m = new Map(cur.map((r) => [r.age, r]));
        incoming.forEach((r) => m.set(r.age, r));
        next = [...m.values()];
      } else next = incoming;
    } else {
      const incoming = sanitizeLkRules(parsed);
      if (merge) {
        const cur = await readAstro<LkRule[]>("lkRules");
        const m = new Map(cur.map((r) => [r.id, r]));
        incoming.forEach((r) => m.set(r.id, r));
        next = [...m.values()];
      } else next = incoming;
    }
    const saved = (await writeAstro(key, next)) as unknown[];
    return NextResponse.json({ ok: true, imported: parsed.length, total: saved.length, mode: merge ? "merge" : "replace" });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
