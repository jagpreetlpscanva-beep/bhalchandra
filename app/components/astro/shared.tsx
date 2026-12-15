"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CITIES } from "@/lib/calculators";

/* ---------------- birth form ---------------- */

export interface BirthForm { dob: string; tob: string; place: string; custom: boolean; lat: string; lon: string; tzone: string }
export const EMPTY_BIRTH: BirthForm = { dob: "", tob: "", place: "Lucknow", custom: false, lat: "", lon: "", tzone: "5.5" };
const LS_KEY = "tathastu_astro_birth_v1";

export function useBirth() {
  const [b, setB] = useState<BirthForm>(EMPTY_BIRTH);
  useEffect(() => {
    try { const raw = localStorage.getItem(LS_KEY); if (raw) setB({ ...EMPTY_BIRTH, ...JSON.parse(raw) }); } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(b)); } catch { /* ignore */ } }, [b]);
  return [b, setB] as const;
}

export function birthBody(b: BirthForm): Record<string, unknown> {
  return { dob: b.dob, tob: b.tob, place: b.place, ...(b.custom ? { lat: b.lat, lon: b.lon, tzone: b.tzone } : {}) };
}
export function birthError(b: BirthForm): string {
  if (!b.dob) return "Enter the date of birth.";
  if (!b.tob) return "Enter the time of birth (24-hour).";
  if (b.custom && (b.lat === "" || b.lon === "" || Number.isNaN(Number(b.lat)) || Number.isNaN(Number(b.lon)))) return "Enter valid latitude and longitude.";
  return "";
}

const inp = "w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm focus:border-[#8a2020] focus:outline-none focus:ring-1 focus:ring-[#8a2020]";
export const inputCls = inp;

export function BirthFormCard({ value, onChange, onSubmit, busy, submitLabel = "Calculate", children }: {
  value: BirthForm; onChange: (b: BirthForm) => void; onSubmit: () => void; busy: boolean; submitLabel?: string; children?: ReactNode;
}) {
  const set = (p: Partial<BirthForm>) => onChange({ ...value, ...p });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="rounded-2xl border border-ink/10 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-semibold text-ink/70">Date of birth
          <input type="date" required value={value.dob} onChange={(e) => set({ dob: e.target.value })} className={`${inp} mt-1`} />
        </label>
        <label className="text-xs font-semibold text-ink/70">Time of birth (24h)
          <input type="time" required value={value.tob} onChange={(e) => set({ tob: e.target.value })} className={`${inp} mt-1`} />
        </label>
        <label className="text-xs font-semibold text-ink/70">Place
          <select value={value.place} disabled={value.custom} onChange={(e) => set({ place: e.target.value })} className={`${inp} mt-1 disabled:opacity-50`}>
            {CITIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#8a2020] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#6f1818] disabled:opacity-60">
            {busy ? "Calculating…" : submitLabel}
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold text-ink/70">
          <input type="checkbox" checked={value.custom} onChange={(e) => set({ custom: e.target.checked })} /> Use custom coordinates
        </label>
        {value.custom && (
          <div className="grid w-full grid-cols-3 gap-2 sm:max-w-md">
            <input aria-label="Latitude" placeholder="Latitude e.g. 26.85" inputMode="decimal" value={value.lat} onChange={(e) => set({ lat: e.target.value })} className={inp} />
            <input aria-label="Longitude" placeholder="Longitude e.g. 80.95" inputMode="decimal" value={value.lon} onChange={(e) => set({ lon: e.target.value })} className={inp} />
            <input aria-label="UTC offset" placeholder="UTC +5.5" inputMode="decimal" value={value.tzone} onChange={(e) => set({ tzone: e.target.value })} className={inp} />
          </div>
        )}
        {children}
      </div>
    </form>
  );
}

/* ---------------- api helper ---------------- */

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 401) { window.location.replace(`/rx-login?next=${encodeURIComponent(window.location.pathname)}`); throw new Error("Session expired — please log in again."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || j.error || `Request failed (${r.status})`);
  return j as T;
}

/* ---------------- small UI atoms ---------------- */

export function Pills<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-ink/20 bg-white p-0.5">
      {options.map(([k, l]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
          className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${value === k ? "bg-[#8a2020] text-white" : "text-ink/70 hover:text-[#8a2020]"}`}>{l}</button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold shadow-sm transition-colors ${value === k ? "bg-[#8a2020] text-white" : "border border-ink/20 bg-white text-ink/70 hover:border-[#8a2020]/50 hover:text-[#8a2020]"}`}>{l}</button>
      ))}
    </div>
  );
}

export function Card({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-4 shadow-sm">
      {(title || right) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-extrabold uppercase tracking-wide text-[#8a2020]">{title}</h3>{right}</div>}
      {children}
    </section>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "error"; children: ReactNode }) {
  const c = kind === "error" ? "border-red-300 bg-red-50 text-red-800" : kind === "warn" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-ink/15 bg-champagne text-ink/80";
  return <div role={kind === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${c}`}>{children}</div>;
}

export const th = "whitespace-nowrap border-b border-ink/15 px-2 py-2 text-left text-xs font-bold uppercase tracking-wide text-ink/60";
export const td = "border-b border-ink/10 px-2 py-2 text-sm";

export const PLANET_UI_COLOR: Record<string, string> = {
  Sun: "#e2661a", Moon: "#5b6b8c", Mars: "#cc2222", Mercury: "#1a8f3c", Jupiter: "#b8860b",
  Venus: "#c026a3", Saturn: "#1a2352", Rahu: "#555555", Ketu: "#7a4a1e",
};

/* ---------------- North-Indian chart ---------------- */

export interface ChartItem { key: string; label: string; color: string; highlight?: boolean; retro?: boolean }
export interface ChartHouse { items: ChartItem[]; num: string | number }

// house polygons in a 400×400 box (house 1 = top kite, then anticlockwise)
const POLY: number[][][] = [
  [[200, 0], [100, 100], [200, 200], [300, 100]],
  [[0, 0], [200, 0], [100, 100]],
  [[0, 0], [100, 100], [0, 200]],
  [[0, 200], [100, 100], [200, 200], [100, 300]],
  [[0, 200], [100, 300], [0, 400]],
  [[0, 400], [100, 300], [200, 400]],
  [[200, 400], [100, 300], [200, 200], [300, 300]],
  [[200, 400], [300, 300], [400, 400]],
  [[400, 400], [300, 300], [400, 200]],
  [[400, 200], [300, 300], [200, 200], [300, 100]],
  [[400, 200], [300, 100], [400, 0]],
  [[400, 0], [300, 100], [200, 0]],
];
const centroid = (p: number[][]) => [p.reduce((a, v) => a + v[0], 0) / p.length, p.reduce((a, v) => a + v[1], 0) / p.length];
const innerVertex = (p: number[][]) => p.reduce((best, v) => (Math.hypot(v[0] - 200, v[1] - 200) < Math.hypot(best[0] - 200, best[1] - 200) ? v : best));

export function NorthChart({ houses, title, selected, onSelect }: { houses: ChartHouse[]; title: string; selected?: string | null; onSelect?: (key: string) => void }) {
  return (
    <svg viewBox="0 0 400 400" role="group" aria-label={title} className="mx-auto h-auto w-full max-w-[420px] select-none">
      <rect x="1" y="1" width="398" height="398" fill="#fffdf7" stroke="#8a2020" strokeWidth="2.5" />
      <path d="M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z" fill="none" stroke="#8a2020" strokeWidth="1.5" />
      {POLY.map((poly, i) => {
        const h = houses[i];
        const [cx, cy] = centroid(poly);
        const [vx, vy] = innerVertex(poly);
        const nx = vx + (cx - vx) * 0.32, ny = vy + (cy - vy) * 0.32;
        const items = h?.items ?? [];
        const cols = items.length > 4 ? 3 : 2;
        const rows = Math.ceil(items.length / cols);
        return (
          <g key={i}>
            <text x={nx} y={ny + 4} textAnchor="middle" fontSize="12" fill="#8a2020" opacity="0.65">{h?.num}</text>
            {items.map((it, j) => {
              const r = Math.floor(j / cols), c = j % cols;
              const inRow = Math.min(cols, items.length - r * cols);
              const x = cx + (c - (inRow - 1) / 2) * 38;
              const y = cy - ((rows - 1) * 18) / 2 + r * 18 - 4;
              const sel = selected === it.key;
              return (
                <g key={it.key} role={onSelect ? "button" : undefined} tabIndex={onSelect ? 0 : undefined} aria-label={`${it.key}${it.highlight ? " (house changed)" : ""}`}
                  onClick={() => onSelect?.(it.key)} onKeyDown={(e) => { if (onSelect && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onSelect(it.key); } }}
                  style={{ cursor: onSelect ? "pointer" : "default", outline: "none" }}>
                  {(it.highlight || sel) && <rect x={x - 18} y={y - 11} width="36" height="19" rx="9" fill={it.highlight ? "#fde68a" : "none"} stroke={sel ? "#8a2020" : "#d97706"} strokeWidth={sel ? 2.5 : 1.5} />}
                  <text x={x} y={y + 4} textAnchor="middle" fontSize="14" fontWeight="700" fill={it.color}>{it.label}{it.retro ? "ᴿ" : ""}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export const fmtDeg = (lon: number) => {
  const d = ((lon % 30) + 30) % 30; const deg = Math.floor(d); const m = Math.floor((d - deg) * 60);
  return `${deg}°${String(m).padStart(2, "0")}'`;
};
export const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 4) % 4]}`;
