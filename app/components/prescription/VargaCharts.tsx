"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { SHODASHAVARGA, VARGA_NAMES, type VargaCode } from "@/lib/varga";
import { buildVargaChart, type KundaliIn, type VargaChartData, type VargaPlanetRow } from "@/lib/vargaChart";
import { RASHIS } from "@/lib/vedic";

/** D1 and D9 are always part of the PDF report; the rest are the astrologer's choice. */
export const PDF_ALWAYS: VargaCode[] = ["D1", "D9"];

/* ---------- North Indian: fixed houses, sign numbers rotate ---------- */
export const N_POLY: [number, number][][] = [
  [[100, 100], [200, 0], [300, 100], [200, 200]],
  [[0, 0], [200, 0], [100, 100]],
  [[0, 0], [100, 100], [0, 200]],
  [[0, 200], [100, 100], [200, 200], [100, 300]],
  [[0, 200], [100, 300], [0, 400]],
  [[0, 400], [100, 300], [200, 400]],
  [[100, 300], [200, 200], [300, 300], [200, 400]],
  [[200, 400], [300, 300], [400, 400]],
  [[400, 400], [300, 300], [400, 200]],
  [[400, 200], [300, 300], [200, 200], [300, 100]],
  [[400, 200], [300, 100], [400, 0]],
  [[400, 0], [300, 100], [200, 0]],
];
export const N_LABEL: [number, number][] = [[200, 80], [100, 28], [28, 100], [88, 200], [28, 300], [100, 372], [200, 320], [300, 372], [372, 300], [312, 200], [372, 100], [300, 28]];
export const N_SIGN: [number, number][] = [[200, 176], [100, 78], [78, 100], [152, 200], [78, 300], [100, 322], [200, 224], [300, 322], [322, 300], [248, 200], [322, 100], [300, 78]];

function PlanetStack({ x, y, items }: { x: number; y: number; items: VargaPlanetRow[] }) {
  const cols = items.length > 4 ? 2 : 1;
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={items.length > 4 ? 13 : 15} fontWeight={700}>
      {items.map((p, i) => (
        <tspan key={p.name} x={cols === 2 ? x + (i % 2 === 0 ? -14 : 14) : x} dy={cols === 2 ? (i % 2 === 0 ? (i === 0 ? -((Math.ceil(items.length / 2) - 1) * 8) : 16) : 0) : (i === 0 ? -((items.length - 1) * 8) : 16)} fill={p.color}>{p.abbr}</tspan>
      ))}
    </text>
  );
}

export function NorthChart({ c }: { c: VargaChartData }) {
  return (
    <svg viewBox="-4 -4 408 408" className="mx-auto block w-full max-w-[420px]" role="img" aria-label={`${c.title} — उत्तर भारतीय चार्ट`}>
      <rect x="0" y="0" width="400" height="400" fill="#fffdf8" stroke="#a01414" strokeWidth="2" />
      {N_POLY.map((pts, i) => <polygon key={i} points={pts.map((q) => q.join(",")).join(" ")} fill="none" stroke="#a01414" strokeWidth="1.5" />)}
      {c.houses.map((h, i) => (
        <g key={h.house}>
          <text x={N_SIGN[i][0]} y={N_SIGN[i][1]} textAnchor="middle" fontSize="11" fill="#7a6a55">{h.sign + 1}</text>
          {i === 0 && <text x={N_LABEL[0][0]} y={N_LABEL[0][1] - 26} textAnchor="middle" fontSize="10" fill="#a01414" fontWeight={700}>लग्न</text>}
          <PlanetStack x={N_LABEL[i][0]} y={N_LABEL[i][1] + (i === 0 ? 4 : 0)} items={h.planets} />
        </g>
      ))}
    </svg>
  );
}

/* ---------- South Indian: fixed signs ---------- */
const S_CELL: Record<number, [number, number]> = { 11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0], 10: [0, 1], 3: [3, 1], 9: [0, 2], 4: [3, 2], 8: [0, 3], 7: [1, 3], 6: [2, 3], 5: [3, 3] };
export function SouthChart({ c }: { c: VargaChartData }) {
  const W = 100;
  return (
    <svg viewBox="-4 -4 408 408" className="mx-auto block w-full max-w-[420px]" role="img" aria-label={`${c.title} — दक्षिण भारतीय चार्ट`}>
      <rect x="0" y="0" width="400" height="400" fill="#fffdf8" stroke="#a01414" strokeWidth="2" />
      {Object.entries(S_CELL).map(([s, [cx, cy]]) => {
        const sign = Number(s);
        const house = ((sign - c.ascSign + 12) % 12) + 1;
        const items = c.planets.filter((p) => p.sign === sign);
        const x = cx * W, y = cy * W;
        return (
          <g key={s}>
            <rect x={x} y={y} width={W} height={W} fill="none" stroke="#a01414" strokeWidth="1.5" />
            {sign === c.ascSign && <line x1={x} y1={y} x2={x + 22} y2={y + 22} stroke="#a01414" strokeWidth="1.5" />}
            <text x={x + W - 6} y={y + 13} textAnchor="end" fontSize="10" fill="#7a6a55">{sign + 1}</text>
            {sign === c.ascSign && <text x={x + 5} y={y + 13} fontSize="10" fill="#a01414" fontWeight={700}>लग्न</text>}
            <text x={x + W / 2} y={y + 36} textAnchor="middle" fontSize="13" fontWeight={700}>
              {items.map((p, i) => <tspan key={p.name} x={x + W / 2 + (items.length > 3 ? (i % 2 ? 16 : -16) : 0)} dy={i === 0 ? 0 : items.length > 3 ? (i % 2 ? 0 : 16) : 16} fill={p.color}>{p.abbr}</tspan>)}
            </text>
            <title>{`${RASHIS[sign]} — भाव ${house}`}</title>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Modal ---------- */
function VargaModal({ chart, onClose }: { chart: VargaChartData; onClose: () => void }) {
  const [style, setStyle] = useState<"north" | "south">("north");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const f = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, [href], input, [tabindex]:not([tabindex='-1'])")).filter((el) => !el.hasAttribute("disabled"));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("keydown", onKey, true); document.body.style.overflow = prevOverflow; opener?.focus?.(); };
  }, [onClose]);

  return (
    <div className="rx-noprint fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="varga-modal-title" className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center gap-2 border-b border-ink/10 px-4 py-3">
          <h2 id="varga-modal-title" className="min-w-0 flex-1 truncate text-base font-extrabold text-[#1f4e79]">{chart.title}</h2>
          <div role="group" aria-label="Chart style" className="flex overflow-hidden rounded-lg border border-ink/20 text-xs font-semibold">
            <button type="button" aria-pressed={style === "north"} onClick={() => setStyle("north")} className={`px-3 py-1.5 ${style === "north" ? "bg-[#1f4e79] text-white" : "bg-white text-ink/70"}`}>North</button>
            <button type="button" aria-pressed={style === "south"} onClick={() => setStyle("south")} className={`px-3 py-1.5 ${style === "south" ? "bg-[#1f4e79] text-white" : "bg-white text-ink/70"}`}>South</button>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="rounded-lg border border-ink/20 px-3 py-1.5 text-sm font-bold text-ink/70 hover:bg-ink/5">✕</button>
        </div>
        <div className="overflow-y-auto p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>{style === "north" ? <NorthChart c={chart} /> : <SouthChart c={chart} />}</div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <caption className="sr-only">{chart.title} planet positions</caption>
                <thead>
                  <tr className="bg-[#1f4e79]/10 text-left">
                    {["Planet", "Sign", "House", "Degree", "Nakshatra"].map((h) => <th key={h} scope="col" className="border border-[#1f4e79]/20 px-2 py-1.5 font-semibold text-[#1f4e79]">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-[#faf6ee]">
                    <th scope="row" className="border border-[#1f4e79]/15 px-2 py-1.5 text-left font-bold">Ascendant</th>
                    <td className="border border-[#1f4e79]/15 px-2 py-1.5">{RASHIS[chart.ascSign]}</td>
                    <td className="border border-[#1f4e79]/15 px-2 py-1.5">1</td>
                    <td className="border border-[#1f4e79]/15 px-2 py-1.5 font-mono">{chart.asc.degree}</td>
                    <td className="border border-[#1f4e79]/15 px-2 py-1.5">{chart.asc.nakshatra}</td>
                  </tr>
                  {chart.planets.map((p) => (
                    <tr key={p.name}>
                      <th scope="row" className="border border-[#1f4e79]/15 px-2 py-1.5 text-left font-bold" style={{ color: p.color }}>{p.name}</th>
                      <td className="border border-[#1f4e79]/15 px-2 py-1.5">{RASHIS[p.sign]}</td>
                      <td className="border border-[#1f4e79]/15 px-2 py-1.5">{p.house}</td>
                      <td className="border border-[#1f4e79]/15 px-2 py-1.5 font-mono">{p.degree}</td>
                      <td className="border border-[#1f4e79]/15 px-2 py-1.5">{p.nakshatra}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[10px] text-ink/50">The table shows calculated values only.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Section ---------- */
export function VargaCharts({ kundali, included, onIncludedChange, footer }: { kundali: unknown; included: VargaCode[]; onIncludedChange: (v: VargaCode[]) => void; footer?: ReactNode }) {
  const [open, setOpen] = useState<VargaCode | null>(null);
  const k = kundali as KundaliIn | null;
  const ready = !!k && Array.isArray(k.planets) && typeof k.ascendant_lon === "number";
  const chart = useMemo(() => (ready && open ? buildVargaChart(k as KundaliIn, open) : null), [ready, open, k]);

  const toggle = (code: VargaCode) => {
    if (PDF_ALWAYS.includes(code)) return;
    onIncludedChange(included.includes(code) ? included.filter((c) => c !== code) : [...included, code]);
  };

  return (
    <section aria-labelledby="varga-heading" className="rx-noprint rounded-2xl border border-[#8a2020]/10 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h3 id="varga-heading" className="text-xl font-extrabold text-[#8a2020]">Charts to print in PDF</h3>
        <span className="shrink-0 text-xs text-ink/50">{SHODASHAVARGA.length} divisional charts</span>
      </div>
      <p className="mb-3 text-xs text-ink/55">Tick a chart to add it to the PDF report (D1 and D9 are always included). Click a chart name to view it.</p>
      {!ready && <p className="mb-2 text-xs text-ink/45">Charts become available once the birth details are filled.</p>}
      <ul className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
        {SHODASHAVARGA.map((code) => {
          const always = PDF_ALWAYS.includes(code);
          const on = always || included.includes(code);
          return (
            <li key={code} className={`flex items-center overflow-hidden rounded-lg border ${on ? "border-[#c8902c]/70 bg-[#fdf3d6]" : "border-ink/15 bg-white"}`}>
              <label className="flex shrink-0 cursor-pointer items-center py-2 pl-2.5 pr-1" title={always ? "Always in the PDF" : "Add to PDF"}>
                <input type="checkbox" checked={on} disabled={always} onChange={() => toggle(code)} className="h-4 w-4 accent-[#6d1414]" aria-label={`Include ${code} in the PDF`} />
              </label>
              <button type="button" disabled={!ready} onClick={() => setOpen(code)} title="View chart" className="min-w-0 flex-1 truncate px-1.5 py-2 text-left text-[13px] font-semibold text-ink/85 hover:text-[#8a2020] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8a2020] disabled:opacity-50">
                <b className="font-extrabold">{code}</b> {VARGA_NAMES[code]}{always && <span className="font-normal text-ink/55"> · always</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {footer}
      {chart && <VargaModal chart={chart} onClose={() => setOpen(null)} />}
    </section>
  );
}
