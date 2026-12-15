"use client";

import { useState } from "react";
import type { Analysis } from "@/lib/astro/analysis";
import { AnalysisFrame, fmtD } from "./AnalysisShared";
import { Card } from "./shared";

function Tree({ a }: { a: Analysis }) {
  const cur = a.dasha.find((d) => d.status === "current");
  const curAntar = cur?.antars.find((x) => x.isCurrent);
  const curPrat = curAntar?.pratyantars.find((x) => x.isCurrent);
  const [openM, setOpenM] = useState<Record<string, boolean>>(cur ? { [cur.lord]: true } : {});
  const [openA, setOpenA] = useState<Record<string, boolean>>(cur && curAntar ? { [`${cur.lord}-${curAntar.lord}`]: true } : {});
  const bal = a.dashaBalance;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Mahadasha", cur?.lord, cur ? `${fmtD(cur.start)} → ${fmtD(cur.end)}` : ""], ["Antardasha", curAntar?.lord, curAntar ? `${fmtD(curAntar.start)} → ${fmtD(curAntar.end)}` : ""], ["Pratyantar", curPrat?.lord, curPrat ? `${fmtD(curPrat.start)} → ${fmtD(curPrat.end)}` : ""]].map(([t, l, d]) => (
          <div key={t} className="rounded-2xl bg-[#3a1210] p-4 text-white shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#deb35a]">{t}</p>
            <p className="mt-1 font-serif text-2xl">{l ?? "—"}</p>
            <p className="text-xs text-white/70">{d}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-ink/70">Balance of {bal.lord} dasha at birth: <b>{bal.years}y {bal.months}m {bal.days}d</b> · Moon in {a.moonNakshatra} pada {a.moonPada}</p>
      <Card title="Vimshottari timeline">
        <ul className="space-y-2">
          {a.dasha.map((m) => (
            <li key={m.lord} className={`rounded-xl border ${m.status === "current" ? "border-[#8a2020] bg-[#fff6e6]" : "border-ink/10 bg-white"}`}>
              <button type="button" aria-expanded={!!openM[m.lord]} onClick={() => setOpenM({ ...openM, [m.lord]: !openM[m.lord] })} className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-left">
                <span className="font-extrabold text-[#3a1210]">{openM[m.lord] ? "▾" : "▸"} {m.lord} <span className="text-xs font-semibold uppercase text-ink/50">{m.status === "current" ? "running" : m.status}</span></span>
                <span className="text-sm text-ink/70">{fmtD(m.start)} → {fmtD(m.end)}</span>
              </button>
              {openM[m.lord] && (
                <ul className="space-y-1 px-3 pb-3 pl-6">
                  {m.antars.map((x) => {
                    const k = `${m.lord}-${x.lord}`;
                    return (
                      <li key={k}>
                        <button type="button" aria-expanded={!!openA[k]} onClick={() => setOpenA({ ...openA, [k]: !openA[k] })} className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${x.isCurrent ? "bg-[#8a2020] text-white" : "hover:bg-ink/5"}`}>
                          <span className="font-bold">{openA[k] ? "▾" : "▸"} {x.lord}</span><span>{fmtD(x.start)} → {fmtD(x.end)}</span>
                        </button>
                        {openA[k] && (
                          <ul className="mt-1 space-y-0.5 pl-6 text-xs">
                            {x.pratyantars.map((p) => (
                              <li key={p.lord} className={`flex justify-between gap-2 rounded px-2 py-1 ${p.isCurrent ? "bg-[#deb35a]/40 font-bold" : ""}`}><span>{p.lord}</span><span>{fmtD(p.start)} → {fmtD(p.end)}</span></li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function DashaView() {
  return <AnalysisFrame submitLabel="Show Dasha" intro="Enter birth details to see the running Mahadasha, Antardasha, Pratyantar and the full Vimshottari timeline.">{(a) => <Tree a={a} />}</AnalysisFrame>;
}
