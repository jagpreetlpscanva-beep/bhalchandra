"use client";

import { useMemo, useState } from "react";
import type { Analysis } from "@/lib/astro/analysis";
import { SIGNS_EN } from "@/lib/astro/core";
import { AnalysisFrame } from "./AnalysisShared";
import { ChalitView } from "./ChalitView";
import { Card, NorthChart, Tabs, td, th, type ChartHouse } from "./shared";

type Tab = "d1" | "moon" | "d9" | "chalit";

function houses(a: Analysis, lagnaSign: number, signOf: (p: Analysis["planets"][number]) => number): ChartHouse[] {
  return Array.from({ length: 12 }, (_, i) => ({
    num: ((lagnaSign + i) % 12) + 1,
    items: a.planets.filter((p) => signOf(p) === (lagnaSign + i) % 12).map((p) => ({ key: p.en, label: p.abbr, color: p.color, retro: p.retro && p.en !== "Rahu" && p.en !== "Ketu" })),
  }));
}

export function ChartPageView() {
  const [tab, setTab] = useState<Tab>("d1");
  return (
    <div className="space-y-4">
      <Tabs value={tab} onChange={setTab} tabs={[["d1", "Lagna (D1)"], ["moon", "Chandra Kundli"], ["d9", "Navamsa (D9)"], ["chalit", "Chalit Kundli"]]} />
      {tab === "chalit" ? <ChalitView /> : (
        <AnalysisFrame submitLabel="Show Kundli" intro="Enter birth details and press Show Kundli. Details entered in the prescription pad are filled in automatically.">
          {(a, place) => <Charts a={a} place={place} tab={tab} />}
        </AnalysisFrame>
      )}
    </div>
  );
}

function Charts({ a, place, tab }: { a: Analysis; place: string; tab: Exclude<Tab, "chalit"> }) {
  const d1 = useMemo(() => houses(a, a.ascSign, (p) => p.sign), [a]);
  const moon = useMemo(() => houses(a, a.moonSign, (p) => p.sign), [a]);
  const d9 = useMemo(() => houses(a, a.ascNavamsa, (p) => p.navamsa), [a]);
  const shown = tab === "d1" ? d1 : tab === "moon" ? moon : d9;
  const title = tab === "d1" ? `Lagna Kundli — ${a.ascName} ascendant` : tab === "moon" ? `Chandra Kundli — Moon in ${SIGNS_EN[a.moonSign]}` : `Navamsa — ${SIGNS_EN[a.ascNavamsa]} Lagna`;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
      <Card title={title}>
        <NorthChart houses={shown} title={title} />
        <p className="mt-2 text-center text-xs text-ink/60">{place} · Lagna {a.ascName} {a.ascDegree} · Moon {a.moonNakshatra} pada {a.moonPada}</p>
      </Card>
      <Card title="Planet positions">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead><tr><th className={th}>Planet</th><th className={th}>Sign</th><th className={th}>Degree</th><th className={th}>House</th><th className={th}>Nakshatra</th><th className={th}>Lord</th><th className={th}>Navamsa</th><th className={th}>State</th></tr></thead>
            <tbody>
              {a.planets.map((p) => (
                <tr key={p.en}>
                  <td className={`${td} font-bold`} style={{ color: p.color }}>{p.hi} <span className="text-xs font-normal text-ink/50">{p.en}</span>{p.retro && p.en !== "Rahu" && p.en !== "Ketu" ? " ᴿ" : ""}</td>
                  <td className={td}>{p.signName}</td><td className={td}>{p.degree}</td><td className={td}>{p.house}</td>
                  <td className={td}>{p.nakshatra} ({p.pada})</td><td className={td}>{p.nakshatraLord}</td><td className={td}>{SIGNS_EN[p.navamsa]}</td>
                  <td className={td}>{p.dignity === "Neutral" || p.dignity === "—" ? <span className="text-ink/40">—</span> : <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.dignity === "Debilitated" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}>{p.dignity}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
