import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/astro/guard";
import { isAstroKey } from "@/lib/astro/validate";
import { readAstro, writeAstro, resetAstro } from "@/lib/astro/repo";

export const dynamic = "force-dynamic";

/** Settings + rule collections for the advanced modules. Login required for every verb. */
export async function GET(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const denied = await requireAuth(); if (denied) return denied;
  const { key } = await ctx.params;
  if (!isAstroKey(key)) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
  return NextResponse.json(await readAstro(key));
}

export async function PUT(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const denied = await requireAuth(); if (denied) return denied;
  const { key } = await ctx.params;
  if (!isAstroKey(key)) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  try {
    const saved = await writeAstro(key, body);
    return NextResponse.json({ ok: true, value: saved });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const denied = await requireAuth(); if (denied) return denied;
  const { key } = await ctx.params;
  if (!isAstroKey(key)) return NextResponse.json({ error: "Unknown key" }, { status: 404 });
  return NextResponse.json({ ok: true, value: await resetAstro(key) });
}
