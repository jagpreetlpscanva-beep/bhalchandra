"use client";

/**
 * Screen-only North Indian chart with clickable planets and graha-aspect arrows.
 * Nothing here touches the PDF/print pipeline — the PDF keeps using its own chart images.
 */
import { useId, useMemo } from "react";
import { N_LABEL, N_POLY, N_SIGN } from "./VargaCharts";

/* ---------------- planets + aspect rules ---------------- */
export const ASPECT_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;
export type AspectPlanet = (typeof ASPECT_PLANETS)[number];

/**
 * THE one place to change aspect rules.
 * Each number is counted from the planet's own house (own house = 1).
 * Every planet casts the 7th; Mars adds 4th + 8th; Jupiter 5th + 9th; Saturn 3rd + 10th; Rahu/Ketu 5th + 7th + 9th.
 */
export const PLANET_ASPECTS: Record<AspectPlanet, number[]> = {
  Sun: [7], Moon: [7], Mercury: [7], Venus: [7],
  Mars: [4, 7, 8],
  Jupiter: [5, 7, 9],
  Saturn: [3, 7, 10],
  Rahu: [5, 7, 9],
  Ketu: [5, 7, 9],
};

/** House (1-12) hit by the `aspect`-th aspect of a planet standing in `house`. */
export const aspectTarget = (house: number, aspect: number) => ((house - 1 + aspect - 1) % 12) + 1;

export interface AspectHit { aspect: number; house: number }
export const planetAspects = (planet: AspectPlanet, house: number): AspectHit[] =>
  PLANET_ASPECTS[planet].map((aspect) => ({ aspect, house: aspectTarget(house, aspect) }));

/** Data uses Hindi planet keys; this is display-only (stored values never change). */
const HI_EN: Record<string, AspectPlanet> = {
  "सूर्य": "Sun", "चंद्र": "Moon", "चन्द्र": "Moon", "चंद्रमा": "Moon", "चन्द्रमा": "Moon", "मंगल": "Mars", "बुध": "Mercury",
  "गुरु": "Jupiter", "शुक्र": "Venus", "शनि": "Saturn", "राहु": "Rahu", "केतु": "Ketu",
};
export function planetEn(name: string): AspectPlanet | null {
  if (HI_EN[name]) return HI_EN[name];
  return (ASPECT_PLANETS as readonly string[]).includes(name) ? (name as AspectPlanet) : null;
}
/** English label for display; unknown names pass through untouched. */
export const enName = (name: string) => planetEn(name) ?? name;

const ABBR: Record<AspectPlanet, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
const FALLBACK_COLOR: Record<AspectPlanet, string> = { Sun: "#e2661a", Moon: "#3a6ea5", Mars: "#c0392b", Mercury: "#2e8b3d", Jupiter: "#b8860b", Venus: "#8e3a9e", Saturn: "#2b3a9a", Rahu: "#5b3a8a", Ketu: "#7a4a2a" };
const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

/* ---------------- data shape ---------------- */
export interface AspectChartData {
  /** ascendant sign 0-11 (only used for the sign numbers in the chart) */
  ascSign: number;
  /** ascendant degree inside its sign, already formatted (e.g. 12°34'56") */
  ascDeg?: string;
  /** `deg` = degree inside the sign, already formatted precisely (°′″) */
  planets: { name: string; color?: string; house: number; deg?: string; retro?: boolean }[];
}
interface Placed { key: AspectPlanet; house: number; color: string; deg?: string; retro?: boolean }
function place(data: AspectChartData | null): Placed[] {
  if (!data) return [];
  const out: Placed[] = [];
  for (const p of data.planets) {
    const key = planetEn(p.name);
    if (key && Number.isFinite(p.house) && p.house >= 1 && p.house <= 12) out.push({ key, house: p.house, color: p.color || FALLBACK_COLOR[key], deg: p.deg, retro: p.retro });
  }
  return out;
}

/* ---------------- geometry ---------------- */
const NAVY = "#2b3a9a";
const centroid = (i: number): [number, number] => {
  const pts = N_POLY[i];
  return [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
};
const CENTERS = N_POLY.map((_, i) => centroid(i));

type Item = { key: AspectPlanet | "As"; color: string; deg?: string };
function slot(i: number, idx: number, n: number): [number, number] {
  const [cx, cy] = N_LABEL[i];
  const diamond = i % 3 === 0;
  const cols = n > (diamond ? 4 : 2) ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const gap = cols === 2 ? 31 : 33;
  const col = cols === 2 ? idx % 2 : 0;
  const row = Math.floor(idx / cols);
  return [cx + (cols === 2 ? (col ? 24 : -24) : 0), cy + (i === 0 ? 4 : 0) + (row - (rows - 1) / 2) * gap];
}

/* ---------------- chart ---------------- */
export function AspectChart({ data, selected, onSelect }: { data: AspectChartData; selected: AspectPlanet | null; onSelect: (p: AspectPlanet | null) => void }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const placed = useMemo(() => place(data), [data]);
  const sel = selected ? placed.find((p) => p.key === selected) ?? null : null;
  const hits = sel ? planetAspects(sel.key, sel.house) : [];
  const hitHouses = new Set(hits.map((h) => h.house));

  const items: Item[][] = Array.from({ length: 12 }, () => []);
  items[0].push({ key: "As", color: "#7a1020", deg: data.ascDeg });
  placed.forEach((p) => items[p.house - 1].push({ key: p.key, color: p.color, deg: p.deg }));

  const pos = new Map<string, [number, number]>();
  items.forEach((list, i) => list.forEach((it, idx) => pos.set(it.key, slot(i, idx, list.length))));

  return (
    <svg viewBox="-4 -4 408 408" className="mx-auto block w-full select-none" role="group" aria-label="North Indian chart — click a planet to see its aspects">
      <defs>
        <marker id={`ah${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={NAVY} />
        </marker>
      </defs>
      <rect x="0" y="0" width="400" height="400" fill="#fffbf2" />
      {N_POLY.map((pts, i) => (
        <polygon
          key={i}
          points={pts.map((q) => q.join(",")).join(" ")}
          fill={sel && sel.house === i + 1 ? "#e4e6fb" : hitHouses.has(i + 1) ? "#fde7b3" : "none"}
          stroke="#b5832b"
          strokeWidth="1.5"
        />
      ))}
      <rect x="0" y="0" width="400" height="400" fill="none" stroke="#7a1020" strokeWidth="2.5" />

      {N_SIGN.map(([x, y], i) => (
        <text key={i} x={x} y={y} textAnchor="middle" fontSize="12" fill="#9a7b3f" pointerEvents="none">{((data.ascSign + i) % 12) + 1}</text>
      ))}

      {items.map((list, i) => list.map((it, idx) => {
        const [x, y] = slot(i, idx, list.length);
        const fs = list.length > 4 ? 14 : 16;
        const short = it.deg ? it.deg.replace(/[″"]$/, "") : ""; // chart shows °′ + seconds without the trailing mark
        const degEl = (on: boolean) => short ? <text x={x} y={y + 12} textAnchor="middle" dominantBaseline="central" fontSize={8.5} fontWeight={600} fill={on ? NAVY : "#6b5a44"} pointerEvents="none">{short}</text> : null;
        if (it.key === "As") return <g key="As" pointerEvents="none"><text x={x} y={y - 4} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={800} fill={it.color}>As</text>{degEl(false)}</g>;
        const on = selected === it.key;
        const toggle = () => onSelect(on ? null : it.key as AspectPlanet);
        return (
          <g
            key={it.key}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${it.key} in house ${i + 1}${on ? " — click to clear aspects" : " — click to show aspects"}`}
            onClick={toggle}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}
            style={{ cursor: "pointer", outline: "none" }}
          >
            <rect x={x - 21} y={y - 14} width="42" height="29" rx="8" fill={on ? "#e4e6fb" : "transparent"} stroke={on ? NAVY : "none"} strokeWidth="1.5" />
            <text x={x} y={y - 4} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={800} fill={on ? NAVY : it.color}>{ABBR[it.key as AspectPlanet]}</text>
            {degEl(on)}
          </g>
        );
      }))}

      {sel && hits.map(({ aspect, house }) => {
        const from = pos.get(sel.key) ?? CENTERS[sel.house - 1];
        const to = CENTERS[house - 1];
        const dx = to[0] - from[0], dy = to[1] - from[1];
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const x1 = from[0] + ux * 20, y1 = from[1] + uy * 20;
        const x2 = to[0] - ux * 9, y2 = to[1] - uy * 9;
        const bx = x1 + (x2 - x1) * 0.42, by = y1 + (y2 - y1) * 0.42;
        return (
          <g key={aspect} pointerEvents="none">
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={NAVY} strokeWidth="2" strokeDasharray="6 4" markerEnd={`url(#ah${uid})`} />
            <rect x={bx - 17} y={by - 9} width="34" height="18" rx="9" fill={NAVY} />
            <text x={bx} y={by} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight={700} fill="#fff">{ord(aspect)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------- planet chips ---------------- */
export function AspectChips({ data, selected, onSelect }: { data: AspectChartData | null; selected: AspectPlanet | null; onSelect: (p: AspectPlanet | null) => void }) {
  const have = useMemo(() => new Set(place(data).map((p) => p.key)), [data]);
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Planets">
      {ASPECT_PLANETS.map((p) => {
        const on = selected === p;
        return (
          <button
            key={p}
            type="button"
            disabled={!have.has(p)}
            aria-pressed={on}
            onClick={() => onSelect(on ? null : p)}
            className={`rounded-full border px-3 py-1 text-sm font-semibold transition-colors disabled:opacity-40 ${on ? "border-[#6d1414] bg-[#6d1414] text-white" : "border-[#c8902c]/40 bg-white text-ink/80 hover:border-[#8a2020]/50"}`}
          >{p}</button>
        );
      })}
    </div>
  );
}

/* ---------------- text summary ---------------- */
export function AspectSummary({ data, selected }: { data: AspectChartData | null; selected: AspectPlanet | null }) {
  const placed = useMemo(() => place(data), [data]);
  const sel = selected ? placed.find((p) => p.key === selected) : null;
  if (!sel) return <p className="rounded-lg bg-[#eef0fb] px-3.5 py-2.5 text-sm text-[#2b3a9a]/80">Click a planet in the chart or below to see its aspects.</p>;
  const hits = planetAspects(sel.key, sel.house);
  return (
    <p className="rounded-lg bg-[#eef0fb] px-3.5 py-2.5 text-sm leading-relaxed text-[#2b3a9a]" aria-live="polite">
      <b>{sel.key} aspects:</b> <span className="text-[#2b3a9a]/70">(from House {sel.house})</span>{" "}
      {hits.map((h, i) => {
        const occ = placed.filter((p) => p.house === h.house && p.key !== sel.key).map((p) => p.key);
        return (
          <span key={h.aspect}>
            {i > 0 && <span className="mx-1 text-[#2b3a9a]/50">·</span>}
            {ord(h.aspect)} <span className="text-[#2b3a9a]/50">→</span> House {h.house}
            {occ.length > 0 && <span className="text-[#2b3a9a]/60"> ({occ.join(", ")})</span>}
          </span>
        );
      })}
    </p>
  );
}

/* ---------------- precise positions table ---------------- */
const SIGNS_EN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export function AspectTable({ data }: { data: AspectChartData | null }) {
  const placed = useMemo(() => place(data), [data]);
  if (!data || placed.length === 0) return null;
  const sign = (house: number) => SIGNS_EN[(data.ascSign + house - 1) % 12];
  const th = "border border-[#c8902c]/30 px-2 py-1.5 text-left font-bold text-[#8a2020]";
  const td = "border border-[#c8902c]/20 px-2 py-1.5";
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs sm:text-sm">
        <caption className="sr-only">Planet positions</caption>
        <thead><tr className="bg-[#fdf3d6]"><th className={th}>Planet</th><th className={th}>Sign</th><th className={th}>Degree</th><th className={th}>House</th></tr></thead>
        <tbody>
          <tr className="bg-[#fffaf0]"><td className={`${td} font-bold`}>Ascendant</td><td className={td}>{sign(1)}</td><td className={`${td} font-mono`}>{data.ascDeg ?? "—"}</td><td className={td}>1</td></tr>
          {placed.map((p) => (
            <tr key={p.key}>
              <td className={`${td} font-bold`} style={{ color: p.color }}>{p.key}{p.retro ? " (R)" : ""}</td>
              <td className={td}>{sign(p.house)}</td>
              <td className={`${td} font-mono`}>{p.deg ?? "—"}</td>
              <td className={td}>{p.house}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
