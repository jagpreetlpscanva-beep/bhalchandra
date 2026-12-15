"use client";

import { useState } from "react";
import type { Analysis } from "@/lib/astro/analysis";
import { AnalysisFrame } from "./AnalysisShared";
import { Card, Notice, Pills } from "./shared";

const kindCls = (k: string) => k === "good" ? "border-green-300 bg-green-50" : k === "bad" ? "border-red-300 bg-red-50" : "border-amber-300 bg-amber-50";
const strCls = (s: string) => s === "Strong" ? "bg-[#8a2020] text-white" : s === "Moderate" ? "bg-[#deb35a] text-[#3a1210]" : "bg-gray-200 text-gray-700";

function List({ a }: { a: Analysis }) {
  const [f, setF] = useState<"all" | "good" | "bad" | "mixed">("all");
  const list = a.yogs.filter((y) => f === "all" || y.kind === f);
  const cats = Array.from(new Set(list.map((y) => y.category)));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Pills label="Filter" value={f} options={[["all", `All (${a.yogs.length})`], ["good", "Shubh"], ["mixed", "Mixed"], ["bad", "Ashubh"]]} onChange={setF} />
        <span className="text-xs text-ink/60">Lagna {a.ascName} · Moon {a.moonNakshatra}</span>
      </div>
      {!list.length && <Notice>No yog in this group for this chart.</Notice>}
      {cats.map((c) => (
        <Card key={c} title={c}>
          <div className="grid gap-3 md:grid-cols-2">
            {list.filter((y) => y.category === c).map((y) => (
              <article key={y.id} className={`rounded-xl border p-3 ${kindCls(y.kind)}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-extrabold text-[#3a1210]">{y.name}</h4>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${strCls(y.strength)}`}>{y.strength}</span>
                </div>
                <p className="text-sm text-ink/60">{y.hindi}</p>
                <p className="mt-2 text-sm"><b>Why:</b> {y.reason}</p>
                <p className="mt-1 text-sm"><b>Result:</b> {y.effect}</p>
              </article>
            ))}
          </div>
        </Card>
      ))}
      <Notice kind="warn">Yogs are computed from rules on sign, house, dignity and aspect. Strength can change with degrees, combustion and dasha, so confirm each one on the chart before prescribing.</Notice>
    </div>
  );
}

export function YogView() {
  return <AnalysisFrame submitLabel="Find Yogs" intro="Enter birth details to list the Raja, Dhana, Mahapurusha, Chandra and other yogs in the chart.">{(a) => <List a={a} />}</AnalysisFrame>;
}
