"use client";

import { useMemo, useState } from "react";
import type { Analysis } from "@/lib/astro/analysis";
import { AV_PLANETS, AV_REFS, BAV_TOTALS, type AvPlanet } from "@/lib/astro/ashtakvarga";
import { SIGNS_EN } from "@/lib/astro/core";
import { AnalysisFrame } from "./AnalysisShared";
import { Card, NorthChart, Notice, Tabs, td, th, PLANET_UI_COLOR, type ChartHouse } from "./shared";

type Tab = "sav" | "bav" | "prastara" | "shodhana" | "transit";
const SHORT = SIGNS_EN.map((s) => s.slice(0, 3));
const cell = (v: number, hi = 5, lo = 3) => (v >= hi ? "bg-green-100 text-green-900 font-bold" : v <= lo ? "bg-red-50 text-red-800" : "");
const savCell = (v: number) => (v >= 30 ? "bg-green-100 text-green-900 font-bold" : v < 25 ? "bg-red-50 text-red-800" : "");

function chartOf(a: Analysis, vals: number[]): ChartHouse[] {
  return Array.from({ length: 12 }, (_, i) => {
    const sign = (a.ascSign + i) % 12;
    return { num: sign + 1, items: [{ key: `s${sign}`, label: String(vals[sign]), color: vals[sign] >= 28 ? "#15803d" : vals[sign] < 25 ? "#b91c1c" : "#3a1210" }] };
  });
}

function Body({ a }: { a: Analysis }) {
  const [tab, setTab] = useState<Tab>("sav");
  const [pl, setPl] = useState<AvPlanet>("Sun");
  const av = a.ashtakvarga;
  const savChart = useMemo(() => chartOf(a, av.sav), [a, av]);
  const bavChart = useMemo(() => chartOf(a, av.bav[pl].bindus), [a, av, pl]);
  const planetPick = (
    <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Planet">
      {AV_PLANETS.map((p) => (
        <button key={p} role="tab" aria-selected={pl === p} onClick={() => setPl(p)} className={`rounded-full px-3 py-1 text-xs font-bold ${pl === p ? "bg-[#8a2020] text-white" : "border border-ink/20 bg-white text-ink/70"}`}>{p}</button>
      ))}
    </div>
  );
  const bavRows = (rows: { key: string; label: string; vals: number[]; total?: number }[], hi?: (v: number) => string) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-center">
        <thead><tr><th className={th}>&nbsp;</th>{SHORT.map((s, i) => <th key={s} className={`${th} text-center ${i === a.ascSign ? "text-[#8a2020]" : ""}`}>{s}{i === a.ascSign ? " (L)" : ""}</th>)}<th className={`${th} text-center`}>Total</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.key}><td className={`${td} text-left font-bold`} style={{ color: PLANET_UI_COLOR[r.key] }}>{r.label}</td>
            {r.vals.map((v, i) => <td key={i} className={`${td} ${hi ? hi(v) : cell(v)}`}>{v}</td>)}
            <td className={`${td} font-extrabold`}>{r.total ?? r.vals.reduce((x, y) => x + y, 0)}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      <Tabs value={tab} onChange={setTab} tabs={[["sav", "Sarvashtakvarga"], ["bav", "Bhinnashtakvarga"], ["prastara", "Prastara"], ["shodhana", "Shodhana & Pinda"], ["transit", "Gochar (Transit)"]]} />

      {tab === "sav" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
          <Card title="SAV chart (Lagna wise)"><NorthChart houses={savChart} title="Sarvashtakvarga" /><p className="mt-2 text-center text-xs text-ink/60">Total {av.savTotal} bindus · each house shows its sign’s SAV</p></Card>
          <div className="space-y-4">
            <Card title="Bindus by house">
              <div className="overflow-x-auto"><table className="w-full min-w-[520px] border-collapse text-center">
                <thead><tr><th className={th}>House</th>{av.savByHouse.map((_, h) => <th key={h} className={`${th} text-center`}>{h + 1}</th>)}</tr></thead>
                <tbody>
                  <tr><td className={`${td} text-left font-bold`}>Sign</td>{av.savByHouse.map((_, h) => <td key={h} className={td}>{SHORT[(a.ascSign + h) % 12]}</td>)}</tr>
                  <tr><td className={`${td} text-left font-bold`}>SAV</td>{av.savByHouse.map((v, h) => <td key={h} className={`${td} ${savCell(v)}`}>{v}</td>)}</tr>
                </tbody></table></div>
              <p className="mt-2 text-sm text-ink/70">28+ is a supported house; below 25 needs care. Strongest: house {av.savByHouse.indexOf(Math.max(...av.savByHouse)) + 1} ({Math.max(...av.savByHouse)}); weakest: house {av.savByHouse.indexOf(Math.min(...av.savByHouse)) + 1} ({Math.min(...av.savByHouse)}).</p>
            </Card>
            <Card title="Key houses">
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {[[1, "Self / Lagna"], [2, "Wealth"], [4, "Home"], [7, "Marriage"], [9, "Fortune"], [10, "Career"], [11, "Gains"], [12, "Expenses"]].map(([h, t]) => (
                  <li key={h} className="flex justify-between rounded-lg bg-ink/5 px-3 py-1.5"><span>{h}. {t}</span><b className={av.savByHouse[(h as number) - 1] >= 28 ? "text-green-700" : av.savByHouse[(h as number) - 1] < 25 ? "text-red-700" : ""}>{av.savByHouse[(h as number) - 1]}</b></li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink/60">Rule of thumb: house 11 should exceed 10, and 10 should exceed 9 and 12 for steady gains.</p>
            </Card>
          </div>
        </div>
      )}

      {tab === "bav" && (
        <div className="space-y-4">
          <Card title="All Bhinnashtakvarga charts (bindus per sign)">
            {bavRows(AV_PLANETS.map((p) => ({ key: p, label: p, vals: av.bav[p].bindus, total: av.bav[p].total })))}
            <p className="mt-2 text-xs text-ink/60">Green: 5+ bindus (strong) · Red: 3 or fewer (weak). Each planet’s total is fixed: Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56, Venus 52, Saturn 39.</p>
          </Card>
          <Card title="Single planet chart" right={planetPick}>
            <div className="grid gap-4 md:grid-cols-[minmax(0,360px)_1fr]">
              <NorthChart houses={bavChart} title={`${pl} Bhinnashtakvarga`} />
              <div className="text-sm">
                <p className="font-extrabold text-[#3a1210]">{pl} — {av.bav[pl].total} bindus (expected {BAV_TOTALS[pl]})</p>
                <p className="mt-1 text-ink/70">Natal sign: {SIGNS_EN[a.planets.find((x) => x.en === pl)!.sign]} · bindus there: <b>{av.bav[pl].bindus[a.planets.find((x) => x.en === pl)!.sign]}</b></p>
                <p className="mt-1 text-ink/70">A planet with 4+ bindus in its own sign gives its results fully; under 4 it struggles.</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "prastara" && (
        <Card title={`Prastara — ${pl}`} right={planetPick}>
          {bavRows(AV_REFS.map((r) => ({ key: r === "Lagna" ? "" : r, label: r, vals: av.bav[pl].prastara[r] })), (v) => (v ? "bg-green-100 font-bold" : "text-ink/30"))}
          <p className="mt-2 text-xs text-ink/60">Each row shows where that planet (or the Lagna) gives {pl} a bindu. Column sums equal the Bhinnashtakvarga.</p>
        </Card>
      )}

      {tab === "shodhana" && (
        <div className="space-y-4">
          <Card title="Shodhita Ashtakvarga (after Trikona + Ekadhipatya)">
            {bavRows(AV_PLANETS.map((p) => ({ key: p, label: p, vals: av.bav[p].shodhita })), (v) => (v >= 4 ? "bg-green-100 font-bold" : v === 0 ? "text-ink/30" : ""))}
          </Card>
          <Card title="Trikona Shodhana only">
            {bavRows(AV_PLANETS.map((p) => ({ key: p, label: p, vals: av.bav[p].trikona })), (v) => (v >= 4 ? "bg-green-100 font-bold" : v === 0 ? "text-ink/30" : ""))}
          </Card>
          <Card title="Pindas">
            <div className="overflow-x-auto"><table className="w-full min-w-[420px] border-collapse text-center">
              <thead><tr><th className={th}>Planet</th><th className={`${th} text-center`}>Rashi Pinda</th><th className={`${th} text-center`}>Graha Pinda</th><th className={`${th} text-center`}>Shodhya Pinda</th></tr></thead>
              <tbody>{AV_PLANETS.map((p) => (
                <tr key={p}><td className={`${td} text-left font-bold`} style={{ color: PLANET_UI_COLOR[p] }}>{p}</td><td className={td}>{av.bav[p].rashiPinda}</td><td className={td}>{av.bav[p].grahaPinda}</td><td className={`${td} font-extrabold`}>{av.bav[p].shodhyaPinda}</td></tr>
              ))}</tbody></table></div>
            <p className="mt-2 text-xs text-ink/60">Ekadhipatya follows the Raman convention (both signs occupied: no change; both empty: the larger is cut to the smaller, equal become 0; one occupied: the empty sign loses the occupied value). Sun and Moon have no pair.</p>
          </Card>
        </div>
      )}

      {tab === "transit" && (
        <Card title="Gochar with Ashtakvarga — planets right now">
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse">
            <thead><tr><th className={th}>Planet</th><th className={th}>Transit sign</th><th className={th}>From Moon</th><th className={th}>From Lagna</th><th className={`${th} text-center`}>BAV bindus</th><th className={`${th} text-center`}>SAV</th><th className={th}>Kakshya</th><th className={th}>Result</th></tr></thead>
            <tbody>{a.transit.map((t) => (
              <tr key={t.planet}>
                <td className={`${td} font-bold`} style={{ color: PLANET_UI_COLOR[t.planet] }}>{t.planet}</td>
                <td className={td}>{SIGNS_EN[t.sign]} {Math.floor(t.degInSign)}°</td><td className={td}>{t.fromMoon}</td><td className={td}>{t.fromLagna}</td>
                <td className={`${td} text-center ${cell(t.bindus, 5, 3)}`}>{t.bindus}</td><td className={`${td} text-center ${savCell(t.sav)}`}>{t.sav}</td>
                <td className={td}>{t.kakshyaLord} {t.kakshyaBindu ? "✓" : "✗"}</td>
                <td className={td}><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${t.verdict === "Strong" ? "bg-green-100 text-green-800" : t.verdict === "Weak" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>{t.verdict}</span></td>
              </tr>
            ))}</tbody></table></div>
          <p className="mt-2 text-xs text-ink/60">As of {new Date(a.transitAt).toLocaleString("en-IN")}. ✓ means the kakshya lord gives a bindu to the transiting planet in that sign. 5+ bindus: favourable transit; 3 or fewer: weak.</p>
        </Card>
      )}
      <Notice>Charts use the same Lahiri positions as the prescription pad.</Notice>
    </div>
  );
}

export function AshtakvargView() {
  return <AnalysisFrame submitLabel="Show Ashtakvarg" intro="Enter birth details to see Sarvashtakvarga, every Bhinnashtakvarga, Prastara, Shodhana, Pindas and transit bindus.">{(a) => <Body a={a} />}</AnalysisFrame>;
}
