"use client";

import { useMemo, useState } from "react";
import type { ChalitResult } from "@/lib/astro/chalit";
import { BirthFormCard, Card, Notice, NorthChart, Pills, birthBody, birthError, fmtDeg, ordinal, postJson, td, th, useBirth, type ChartHouse } from "./shared";

type Resp = { ok: true; place: string; result: ChalitResult };
const SIGN_NUM = (ascRashi: number, h: number) => ((ascRashi + h - 1) % 12) + 1;

export function ChalitView() {
  const [birth, setBirth] = useBirth();
  const [system, setSystem] = useState<"sripati" | "equal" | "">("");
  const [data, setData] = useState<Resp | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [showHouses, setShowHouses] = useState(false);

  async function run(sys: "sripati" | "equal" | "" = system) {
    const e = birthError(birth); if (e) { setError(e); return; }
    setError(""); setBusy(true);
    try { const r = await postJson<Resp>("/api/astro/chalit", { ...birthBody(birth), ...(sys ? { system: sys } : {}) }); setData(r); setSystem(r.result.system); setSel(null); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not calculate."); }
    finally { setBusy(false); }
  }

  const r = data?.result;
  const { lagna, chalit } = useMemo(() => {
    if (!r) return { lagna: [] as ChartHouse[], chalit: [] as ChartHouse[] };
    const mk = (pick: (p: ChalitResult["planets"][number]) => number, num: (h: number) => number, flag: boolean): ChartHouse[] =>
      Array.from({ length: 12 }, (_, i) => ({
        num: num(i + 1),
        items: r.planets.filter((p) => pick(p) === i + 1).map((p) => ({ key: p.name, label: p.abbr, color: p.color, retro: p.retro && p.en !== "Rahu" && p.en !== "Ketu", highlight: flag && p.changed })),
      }));
    return {
      lagna: mk((p) => p.lagnaHouse, (h) => SIGN_NUM(r.ascRashi, h), true),
      chalit: mk((p) => p.chalitHouse, (h) => r.houses[h - 1].signIdx + 1, true),
    };
  }, [r]);
  const picked = r?.planets.find((p) => p.name === sel) ?? null;

  return (
    <div className="space-y-4">
      <BirthFormCard value={birth} onChange={setBirth} onSubmit={() => run()} busy={busy} submitLabel="Show Chalit Kundli">
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs font-semibold text-ink/70">House system</span>
          <Pills label="House system" value={(system || "sripati") as "sripati" | "equal"} options={[["sripati", "Sripati (default)"], ["equal", "Equal House"]]}
            onChange={(v) => { setSystem(v); if (data) run(v); }} />
        </div>
      </BirthFormCard>
      {error && <Notice kind="error">{error}</Notice>}
      {!r && !error && <Notice>Enter birth details and press <b>Show Chalit Kundli</b>. Planets whose house changes between the Lagna and Chalit charts are highlighted.</Notice>}

      {r && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-[#8a2020] px-3 py-1 text-xs font-bold text-white">{r.system === "sripati" ? "Sripati" : `Equal House (Asc ${r.equalHouseMode === "madhya" ? "= middle of H1" : "= start of H1"})`}</span>
            <span className="text-ink/70">{data!.place} · {r.ayanamsa} · Lagna {r.ascendant.toFixed(2)}° · MC {fmtDeg(r.mc)}</span>
            <span className={`ml-auto rounded-full px-3 py-1 text-xs font-bold ${r.changedCount ? "bg-amber-200 text-amber-900" : "bg-green-100 text-green-800"}`}>
              {r.changedCount ? `${r.changedCount} planet${r.changedCount > 1 ? "s" : ""} change house` : "No planet changes house"}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Lagna chart (Rashi)"><NorthChart houses={lagna} title="Lagna chart" selected={sel} onSelect={setSel} /></Card>
            <Card title="Chalit chart (Bhava)"><NorthChart houses={chalit} title="Chalit chart" selected={sel} onSelect={setSel} /></Card>
          </div>
          <p className="text-xs text-ink/60">Highlighted planets move to a different house in the Chalit chart. Tap any planet in a chart or the table to see its original and Chalit house. Longitude, rashi and nakshatra never change.</p>

          {picked && (
            <div className="rounded-2xl border-2 border-[#8a2020]/40 bg-white p-4 shadow-sm" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold" style={{ color: picked.color }}>{picked.en} <span className="text-sm font-semibold text-ink/60">({picked.name})</span></h3>
                <button onClick={() => setSel(null)} className="text-xs font-bold text-ink/60 hover:text-[#8a2020]">Close ✕</button>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg bg-champagne p-3"><div className="text-xs font-bold uppercase text-ink/60">Original (Lagna) house</div><div className="text-2xl font-extrabold">{ordinal(picked.lagnaHouse)}</div></div>
                <div className={`rounded-lg p-3 ${picked.changed ? "bg-amber-100" : "bg-champagne"}`}><div className="text-xs font-bold uppercase text-ink/60">Chalit house</div><div className="text-2xl font-extrabold">{ordinal(picked.chalitHouse)}</div></div>
                <div className="rounded-lg bg-champagne p-3"><div className="text-xs font-bold uppercase text-ink/60">Result</div><div className="text-sm font-bold">{picked.changed ? `Shifts ${picked.chalitHouse > picked.lagnaHouse || (picked.lagnaHouse === 12 && picked.chalitHouse === 1) ? "forward" : "back"} one house` : "Stays in the same house"}</div></div>
              </div>
              <p className="mt-2 text-sm text-ink/75">{picked.sign} {picked.degree.replace(/"$/, "")} · {picked.nakshatra} · {picked.lon.toFixed(4)}° sidereal (unchanged in both charts)</p>
            </div>
          )}

          <Card title="Planets">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead><tr><th className={th}>Planet</th><th className={th}>Sign</th><th className={th}>Degree</th><th className={th}>Nakshatra</th><th className={th}>Lagna house</th><th className={th}>Chalit house</th><th className={th}>Status</th></tr></thead>
                <tbody>
                  {r.planets.map((p) => (
                    <tr key={p.name} onClick={() => setSel(p.name)} className={`cursor-pointer hover:bg-champagne ${sel === p.name ? "bg-champagne" : ""} ${p.changed ? "font-semibold" : ""}`}>
                      <td className={td}><button onClick={() => setSel(p.name)} className="font-bold" style={{ color: p.color }}>{p.en}{p.retro && p.en !== "Rahu" && p.en !== "Ketu" ? " (R)" : ""}</button></td>
                      <td className={td}>{p.sign}</td><td className={td}>{p.degree}</td><td className={td}>{p.nakshatra}</td>
                      <td className={td}>{p.lagnaHouse}</td><td className={td}>{p.chalitHouse}</td>
                      <td className={td}>{p.changed ? <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">Changed</span> : <span className="text-xs text-ink/50">Same</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="House boundaries" right={<button onClick={() => setShowHouses((v) => !v)} className="text-xs font-bold text-[#8a2020]">{showHouses ? "Hide" : "Show"}</button>}>
            {showHouses ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse">
                  <thead><tr><th className={th}>House</th><th className={th}>Starts</th><th className={th}>Centre (madhya)</th><th className={th}>Ends</th></tr></thead>
                  <tbody>{r.houses.map((h) => <tr key={h.house}><td className={td}>{h.house}</td><td className={td}>{fmtDeg(h.start)} <span className="text-xs text-ink/50">({Math.floor(h.start / 30) + 1})</span></td><td className={td}>{fmtDeg(h.madhya)}</td><td className={td}>{fmtDeg(h.end)}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <p className="text-sm text-ink/60">Bhava start, centre and end for all 12 houses.</p>}
          </Card>
        </>
      )}
    </div>
  );
}
