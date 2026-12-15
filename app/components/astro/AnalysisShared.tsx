"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Analysis } from "@/lib/astro/analysis";
import { BirthFormCard, Notice, Pills, birthBody, birthError, postJson, useBirth } from "./shared";

type Resp = { ok: true; place: string; result: Analysis };

/** Birth form + one /api/astro/analysis call. Auto-runs when the pad already stored a birth. */
export function AnalysisFrame({ submitLabel, intro, children }: { submitLabel: string; intro: string; children: (a: Analysis, place: string) => ReactNode }) {
  const [birth, setBirth] = useBirth();
  const [rahu, setRahu] = useState<"mean" | "true">("mean");
  const [data, setData] = useState<Resp | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const auto = useRef(false);

  async function run(r: "mean" | "true" = rahu) {
    const e = birthError(birth); if (e) { setError(e); return; }
    setError(""); setBusy(true);
    try { setData(await postJson<Resp>("/api/astro/analysis", { ...birthBody(birth), rahu: r })); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not calculate."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (!auto.current && !birthError(birth)) { auto.current = true; void run(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth]);

  return (
    <div className="space-y-4">
      <BirthFormCard value={birth} onChange={setBirth} onSubmit={() => run()} busy={busy} submitLabel={submitLabel}>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs font-semibold text-ink/70">Rahu</span>
          <Pills label="Rahu type" value={rahu} options={[["mean", "Mean (default)"], ["true", "True"]]} onChange={(v) => { setRahu(v); if (data) void run(v); }} />
        </div>
      </BirthFormCard>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Notice>{intro}</Notice>}
      {data && children(data.result, data.place)}
    </div>
  );
}

export const PLANET_CLS = "font-bold";
export const sevCls = (s: string) => s === "High" ? "bg-red-100 text-red-800" : s === "Medium" ? "bg-amber-100 text-amber-900" : s === "Low" ? "bg-yellow-50 text-yellow-800" : "bg-green-100 text-green-800";
export const fmtD = (iso: string | Date) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
