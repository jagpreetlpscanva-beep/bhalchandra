"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { VarshphalResult } from "@/lib/astro/lalkitab";
import { BirthFormCard, Card, Notice, NorthChart, PLANET_UI_COLOR, birthBody, birthError, postJson, td, th, useBirth, type ChartHouse } from "./shared";

type Resp = { ok: true; place: string; includeDraft: boolean; result: VarshphalResult };
const MIN = 1, MAX = 90;

export function LalKitabView() {
  const [birth, setBirth] = useBirth();
  const [age, setAge] = useState(1);
  const [includeDraft, setIncludeDraft] = useState(false);
  const [data, setData] = useState<Resp | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);
  const seq = useRef(0);

  async function load(a: number, draft: boolean) {
    const e = birthError(birth); if (e) { setError(e); return; }
    setError(""); setBusy(true);
    const my = ++seq.current;
    try {
      const r = await postJson<Resp>("/api/astro/lalkitab", { ...birthBody(birth), age: a, includeDraft: draft });
      if (my === seq.current) setData(r);
    } catch (err) { if (my === seq.current) setError(err instanceof Error ? err.message : "Could not calculate."); }
    finally { if (my === seq.current) setBusy(false); }
  }
  const go = (a: number) => { const n = Math.min(MAX, Math.max(MIN, Math.round(a) || MIN)); setAge(n); if (started) load(n, includeDraft); };

  // keyboard: ← / → change age when focus is not inside a text field
  useEffect(() => {
    const h = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(t?.tagName) && (t as HTMLInputElement).type !== "range") return;
      if (!started) return;
      if (ev.key === "ArrowLeft") go(age - 1); else if (ev.key === "ArrowRight") go(age + 1);
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  const r = data?.result;
  const houses = (src: (typeof r extends undefined ? never : NonNullable<typeof r>["natalHouses"]) | null | undefined): ChartHouse[] | null =>
    src ? src.map((names, i) => ({ num: i + 1, items: names.map((n) => ({ key: n, label: n.slice(0, 2), color: PLANET_UI_COLOR[n] })) })) : null;
  const natal = useMemo(() => houses(r?.natalHouses), [r]); // eslint-disable-line react-hooks/exhaustive-deps
  const annual = useMemo(() => houses(r?.annualHouses), [r]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <BirthFormCard value={birth} onChange={setBirth} onSubmit={() => { setStarted(true); load(age, includeDraft); }} busy={busy} submitLabel="Show Varshphal" />

      <Card title="Age">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => go(age - 1)} disabled={age <= MIN || busy} aria-label="Previous age" className="rounded-lg border border-ink/20 px-4 py-2 text-sm font-bold disabled:opacity-40">◀ Prev</button>
          <label className="flex items-center gap-2 text-sm font-semibold">Age
            <input type="number" min={MIN} max={MAX} value={age} onChange={(e) => setAge(Math.min(MAX, Math.max(MIN, Number(e.target.value) || MIN)))}
              onBlur={() => go(age)} onKeyDown={(e) => { if (e.key === "Enter") go(age); }} className="w-20 rounded-lg border border-ink/20 px-2 py-2 text-center text-sm font-bold" />
          </label>
          <button onClick={() => go(age + 1)} disabled={age >= MAX || busy} aria-label="Next age" className="rounded-lg border border-ink/20 px-4 py-2 text-sm font-bold disabled:opacity-40">Next ▶</button>
          <input type="range" min={MIN} max={MAX} value={age} aria-label="Age slider" onChange={(e) => setAge(Number(e.target.value))} onMouseUp={() => go(age)} onTouchEnd={() => go(age)} onKeyUp={() => go(age)} className="min-w-[160px] flex-1 accent-[#8a2020]" />
          <label className="flex items-center gap-2 text-xs font-semibold text-ink/70"><input type="checkbox" checked={includeDraft} onChange={(e) => { setIncludeDraft(e.target.checked); if (started) load(age, e.target.checked); }} /> Include draft rows</label>
        </div>
      </Card>

      {error && <Notice kind="error">{error}</Notice>}
      {!r && !error && <Notice>Enter birth details and press <b>Show Varshphal</b>, then move through ages 1–90. Annual charts use the admin-approved age→house table; nothing is assumed.</Notice>}

      {r && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-[#8a2020] px-3 py-1 text-xs font-bold text-white">Age {r.age}</span>
            <span className="text-ink/70">Year {r.period.from} → {r.period.to} · Natal lagna {r.natalLagna}</span>
            {r.mapping.found && <span className={`ml-auto rounded-full px-3 py-1 text-xs font-bold ${r.mapping.status === "approved" ? "bg-green-100 text-green-800" : "bg-amber-200 text-amber-900"}`}>Mapping: {r.mapping.status} · natal house {r.mapping.lagnaHouse} leads</span>}
          </div>
          {r.reason && <Notice kind={r.usable ? "warn" : "error"}>{r.reason}</Notice>}

          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Janam kundli (natal houses)">{natal && <NorthChart houses={natal} title="Natal chart" />}</Card>
            <Card title={`Varshphal chart — age ${r.age}`}>
              {annual ? <NorthChart houses={annual} title="Varshphal chart" /> : <div className="flex h-full min-h-[200px] items-center justify-center rounded-lg bg-champagne p-6 text-center text-sm text-ink/60">No approved mapping for this age yet — the annual chart is not shown rather than guessed.</div>}
            </Card>
          </div>

          <Card title="Annual planetary positions">
            <div className="overflow-x-auto"><table className="w-full min-w-[560px] border-collapse">
              <thead><tr><th className={th}>Planet</th><th className={th}>Sign</th><th className={th}>Degree</th><th className={th}>Nakshatra</th><th className={th}>Natal house</th><th className={th}>Varshphal house</th></tr></thead>
              <tbody>{r.planets.map((p) => (
                <tr key={p.name}><td className={td}><span className="font-bold" style={{ color: p.color }}>{p.name}</span></td><td className={td}>{p.sign}</td><td className={td}>{p.degree}</td><td className={td}>{p.nakshatra}</td><td className={td}>{p.natalHouse}</td>
                  <td className={`${td} font-bold`}>{p.annualHouse || "—"}</td></tr>))}</tbody>
            </table></div>
          </Card>

          <Card title="Phal · Upay · Parhez">
            {!r.usable ? <p className="text-sm text-ink/60">Available once the annual chart can be shown.</p>
              : r.rules.length === 0 ? <Notice>No {data!.includeDraft ? "" : "approved "}rules match this year&apos;s placements. Rules are added by the admin from a verified source — none are pre-filled. <a className="font-bold underline" href="/prescription-pad/astro/admin">Open Admin</a></Notice>
              : (
                <ul className="space-y-3">
                  {r.rules.map(({ rule, planet, annualHouse }) => (
                    <li key={rule.id} className="rounded-xl border border-ink/10 p-3">
                      <div className="mb-2 flex flex-wrap items-center gap-2"><span className="font-bold" style={{ color: PLANET_UI_COLOR[planet] }}>{planet}</span><span className="text-sm text-ink/70">in Varshphal house {annualHouse}</span>
                        {rule.status === "draft" && <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">DRAFT</span>}</div>
                      <dl className="grid gap-2 text-sm sm:grid-cols-3">
                        <div><dt className="text-xs font-bold uppercase text-ink/60">Phal</dt><dd className="whitespace-pre-wrap">{rule.phal || "—"}</dd></div>
                        <div><dt className="text-xs font-bold uppercase text-ink/60">Upay</dt><dd className="whitespace-pre-wrap">{rule.upay || "—"}</dd></div>
                        <div><dt className="text-xs font-bold uppercase text-ink/60">Parhez</dt><dd className="whitespace-pre-wrap">{rule.parhez || "—"}</dd></div>
                      </dl>
                      {rule.source && <p className="mt-2 text-xs text-ink/55">Source: {rule.source}</p>}
                    </li>
                  ))}
                </ul>
              )}
          </Card>
        </>
      )}
    </div>
  );
}
