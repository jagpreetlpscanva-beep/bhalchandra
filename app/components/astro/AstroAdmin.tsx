"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cyclicDraftAgeMap, type AstroKey, type AstroSettings, type KpEventRule, type LkAgeRow, type LkRule } from "@/lib/astro/defaults";
import { Card, Notice, Tabs, inputCls, th, td } from "./shared";

const PLANET_NAMES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;

type Tab = "settings" | "kpEvents" | "lkAgeMap" | "lkRules";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  if (r.status === 401) { window.location.replace("/rx-login?next=/prescription-pad/astro/admin"); throw new Error("Session expired."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || j.message || `Request failed (${r.status})`);
  return j as T;
}

/** Load / edit / save / reset one collection. */
function useCollection<T>(key: AstroKey) {
  const [data, setData] = useState<T | null>(null);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setData(await api<T>(`/api/astro/data/${key}`)); setDirty(false); } catch (e) { setMsg({ kind: "error", text: (e as Error).message }); }
  }, [key]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const edit = (v: T) => { setData(v); setDirty(true); setMsg(null); };
  const save = async () => {
    setBusy(true); setMsg(null);
    try { const r = await api<{ value: T }>(`/api/astro/data/${key}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); setData(r.value); setDirty(false); setMsg({ kind: "info", text: "Saved." }); }
    catch (e) { setMsg({ kind: "error", text: (e as Error).message }); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!confirm("Reset this section to its built-in defaults? Your edits will be lost.")) return;
    setBusy(true);
    try { const r = await api<{ value: T }>(`/api/astro/data/${key}`, { method: "DELETE" }); setData(r.value); setDirty(false); setMsg({ kind: "info", text: "Reset to defaults." }); }
    catch (e) { setMsg({ kind: "error", text: (e as Error).message }); } finally { setBusy(false); }
  };
  return { data, edit, save, reset, load, dirty, msg, setMsg, busy };
}

function SaveBar({ dirty, busy, onSave, onReset, msg, extra }: { dirty: boolean; busy: boolean; onSave: () => void; onReset: () => void; msg: { kind: "info" | "error"; text: string } | null; extra?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border border-ink/10 bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
      <button onClick={onSave} disabled={!dirty || busy} className="rounded-lg bg-[#8a2020] px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button>
      <button onClick={onReset} disabled={busy} className="rounded-lg border border-ink/20 px-3 py-2 text-sm font-bold text-ink/70">Reset to defaults</button>
      {extra}
      {dirty && <span className="text-xs font-bold text-amber-700">● Unsaved changes</span>}
      {msg && <span className={`text-xs font-bold ${msg.kind === "error" ? "text-red-700" : "text-green-700"}`} role={msg.kind === "error" ? "alert" : "status"}>{msg.text}</span>}
    </div>
  );
}

/** Comma list of houses; commits on blur so typing "2," is not eaten. */
function HouseList({ value, onChange, label }: { value: number[]; onChange: (v: number[]) => void; label: string }) {
  const [t, setT] = useState(value.join(", "));
  useEffect(() => setT(value.join(", ")), [value]);
  const commit = () => {
    const nums = [...new Set(t.split(/[\s,;]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 12))].sort((a, b) => a - b);
    onChange(nums); setT(nums.join(", "));
  };
  return <input aria-label={label} value={t} onChange={(e) => setT(e.target.value)} onBlur={commit} placeholder="e.g. 2, 7, 11" className={inputCls} />;
}

/* ---------- CSV import / export ---------- */
function CsvTools({ k, onDone }: { k: "lkAgeMap" | "lkRules"; onDone: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"replace" | "merge">("merge");
  const [msg, setMsg] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  async function onFile(f: File | undefined) {
    if (!f) return;
    if (mode === "replace" && !confirm("Replace ALL existing rows with this file?")) { if (ref.current) ref.current.value = ""; return; }
    try {
      const text = await f.text();
      const r = await api<{ imported: number; total: number }>(`/api/astro/csv/${k}?mode=${mode}`, { method: "POST", headers: { "Content-Type": "text/csv" }, body: text });
      setMsg({ kind: "info", text: `Imported ${r.imported} rows (${r.total} total).` }); onDone();
    } catch (e) { setMsg({ kind: "error", text: (e as Error).message }); }
    if (ref.current) ref.current.value = "";
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <a href={`/api/astro/csv/${k}`} className="rounded-lg border border-ink/20 px-3 py-2 font-bold text-ink/80 hover:border-[#8a2020]">⬇ Export CSV</a>
      <select aria-label="Import mode" value={mode} onChange={(e) => setMode(e.target.value as "replace" | "merge")} className="rounded-lg border border-ink/20 px-2 py-2 font-semibold">
        <option value="merge">Import: merge</option><option value="replace">Import: replace all</option>
      </select>
      <button onClick={() => ref.current?.click()} className="rounded-lg border border-ink/20 px-3 py-2 font-bold text-ink/80 hover:border-[#8a2020]">⬆ Import CSV</button>
      <input ref={ref} type="file" accept=".csv,text/csv" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      {msg && <span className={`font-bold ${msg.kind === "error" ? "text-red-700" : "text-green-700"}`}>{msg.text}</span>}
    </div>
  );
}

/* ---------- Settings ---------- */
function SettingsTab() {
  const c = useCollection<AstroSettings>("settings");
  const s = c.data; if (!s) return <Notice>Loading…</Notice>;
  const set = (p: Partial<AstroSettings>) => c.edit({ ...s, ...p });
  const lab = "text-xs font-semibold text-ink/70";
  return (
    <div className="space-y-3">
      <SaveBar {...c} onSave={c.save} onReset={c.reset} />
      <Card title="Chalit Kundli">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={lab}>Default house system
            <select className={`${inputCls} mt-1`} value={s.chalitDefaultSystem} onChange={(e) => set({ chalitDefaultSystem: e.target.value as AstroSettings["chalitDefaultSystem"] })}><option value="sripati">Sripati</option><option value="equal">Equal House</option></select></label>
          <label className={lab}>Equal House: Ascendant is…
            <select className={`${inputCls} mt-1`} value={s.equalHouseMode} onChange={(e) => set({ equalHouseMode: e.target.value as AstroSettings["equalHouseMode"] })}><option value="madhya">middle of house 1 (bhava-chalit style)</option><option value="cusp">start of house 1 (Western equal house)</option></select></label>
        </div>
      </Card>
      <Card title="KP Astrology">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={lab}>Default Rahu
            <select className={`${inputCls} mt-1`} value={s.kpDefaultRahu} onChange={(e) => set({ kpDefaultRahu: e.target.value as "mean" | "true" })}><option value="mean">Mean Rahu</option><option value="true">True Rahu</option></select></label>
          <div className={lab}>Event scoring weight by signification level (L1 strongest)
            <div className="mt-1 grid grid-cols-4 gap-2">{s.kpLevelWeights.map((w, i) => (
              <input key={i} aria-label={`Level ${i + 1} weight`} type="number" min={0} max={100} value={w} className={inputCls}
                onChange={(e) => { const n = [...s.kpLevelWeights] as AstroSettings["kpLevelWeights"]; n[i] = Number(e.target.value); set({ kpLevelWeights: n }); }} />))}</div></div>
        </div>
      </Card>
      <Card title="Lal Kitab Varshphal">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={lab}>Minimum age<input type="number" min={1} max={90} className={`${inputCls} mt-1`} value={s.lkMinAge} onChange={(e) => set({ lkMinAge: Number(e.target.value) })} /></label>
          <label className={lab}>Maximum age<input type="number" min={1} max={120} className={`${inputCls} mt-1`} value={s.lkMaxAge} onChange={(e) => set({ lkMaxAge: Number(e.target.value) })} /></label>
          <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-ink/70"><input type="checkbox" checked={s.lkShowDraftByDefault} onChange={(e) => set({ lkShowDraftByDefault: e.target.checked })} /> Show draft rows by default</label>
        </div>
        <p className="mt-2 text-xs text-ink/60">The viewer UI is built for ages 1–90; the server enforces these limits.</p>
      </Card>
    </div>
  );
}

/* ---------- KP events ---------- */
function KpEventsTab() {
  const c = useCollection<KpEventRule[]>("kpEvents");
  const rows = c.data; if (!rows) return <Notice>Loading…</Notice>;
  const upd = (i: number, p: Partial<KpEventRule>) => c.edit(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const add = () => c.edit([...rows, { id: `event${Date.now().toString(36)}`, name: "New event", primaryHouse: 1, positive: [], negative: [], neutral: [], enabled: true, notes: "" }]);
  const lab = "text-xs font-semibold text-ink/70";
  return (
    <div className="space-y-3">
      <SaveBar {...c} onSave={c.save} onReset={c.reset} extra={<button onClick={add} className="rounded-lg border border-ink/20 px-3 py-2 text-sm font-bold">＋ Add event</button>} />
      <Notice>Each event judges the <b>sub lord of its primary cusp</b>: houses it signifies that appear under <b>positive</b> add to the score, <b>negative</b> subtract, <b>neutral</b> are shown but not scored. A house cannot be both positive and negative.</Notice>
      {rows.map((r, i) => (
        <Card key={r.id} title={r.name || "Untitled"} right={
          <div className="flex items-center gap-3 text-xs font-bold">
            <label className="flex items-center gap-1"><input type="checkbox" checked={r.enabled} onChange={(e) => upd(i, { enabled: e.target.checked })} /> Enabled</label>
            <button onClick={() => { if (confirm(`Delete “${r.name}”?`)) c.edit(rows.filter((_, j) => j !== i)); }} className="text-red-700">Delete</button>
          </div>}>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className={`${lab} sm:col-span-2`}>Event name<input className={`${inputCls} mt-1`} value={r.name} onChange={(e) => upd(i, { name: e.target.value })} /></label>
            <label className={lab}>Primary cusp<select className={`${inputCls} mt-1`} value={r.primaryHouse} onChange={(e) => upd(i, { primaryHouse: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, k) => <option key={k + 1} value={k + 1}>{k + 1}</option>)}</select></label>
            <label className={lab}>Id<input className={`${inputCls} mt-1 bg-gray-50`} value={r.id} readOnly /></label>
            <div className={lab}><span className="text-green-700">Positive houses</span><div className="mt-1"><HouseList label="Positive houses" value={r.positive} onChange={(v) => upd(i, { positive: v, negative: r.negative.filter((h) => !v.includes(h)), neutral: r.neutral.filter((h) => !v.includes(h)) })} /></div></div>
            <div className={lab}><span className="text-red-700">Negative houses</span><div className="mt-1"><HouseList label="Negative houses" value={r.negative} onChange={(v) => upd(i, { negative: v, positive: r.positive.filter((h) => !v.includes(h)), neutral: r.neutral.filter((h) => !v.includes(h)) })} /></div></div>
            <div className={lab}><span className="text-blue-700">Neutral houses</span><div className="mt-1"><HouseList label="Neutral houses" value={r.neutral} onChange={(v) => upd(i, { neutral: v.filter((h) => !r.positive.includes(h) && !r.negative.includes(h)) })} /></div></div>
            <label className={lab}>Notes<input className={`${inputCls} mt-1`} value={r.notes} onChange={(e) => upd(i, { notes: e.target.value })} /></label>
          </div>
        </Card>
      ))}
      {rows.length === 0 && <Notice>No events. Add one, or reset to the built-in KP defaults.</Notice>}
    </div>
  );
}

/* ---------- Lal Kitab age map ---------- */
function AgeMapTab() {
  const c = useCollection<LkAgeRow[]>("lkAgeMap");
  const rows = c.data; const [filter, setFilter] = useState<"all" | "draft" | "approved">("all");
  if (!rows) return <Notice>Loading…</Notice>;
  const upd = (age: number, p: Partial<LkAgeRow>) => c.edit(rows.map((r) => (r.age === age ? { ...r, ...p } : r)));
  const approved = rows.filter((r) => r.status === "approved").length;
  const shown = rows.filter((r) => filter === "all" || r.status === filter);
  return (
    <div className="space-y-3">
      <SaveBar {...c} onSave={c.save} onReset={c.reset} extra={<CsvTools k="lkAgeMap" onDone={c.load} />} />
      <Notice kind="warn"><b>Nothing is pre-filled.</b> Sources checked disagree on how age maps to houses, so no table could be verified. Each row says which <b>natal house becomes house 1</b> of that year&apos;s Varshphal. Only <b>approved</b> rows are used; drafts are ignored unless a viewer ticks “Include draft rows”. Enter the table from your authoritative Lal Kitab edition (or import CSV: <code>age,lagnaHouse,status,source</code>).</Notice>
      <Card title={`Age → house mapping (${rows.length} rows, ${approved} approved)`} right={
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <select aria-label="Filter" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="rounded-lg border border-ink/20 px-2 py-1.5"><option value="all">All</option><option value="draft">Drafts</option><option value="approved">Approved</option></select>
          <button onClick={() => { if (!rows.length || confirm("This replaces the whole table with an UNVERIFIED cyclic draft (annual house = natal house + age). Continue?")) c.edit(cyclicDraftAgeMap(1, 90)); }} className="rounded-lg border border-ink/20 px-3 py-1.5">Generate unverified cyclic draft</button>
          <button onClick={() => { if (confirm("Mark every row approved? Only do this after verifying them against your source.")) c.edit(rows.map((r) => ({ ...r, status: "approved" }))); }} className="rounded-lg border border-ink/20 px-3 py-1.5">Approve all</button>
          <button onClick={() => c.edit(rows.map((r) => ({ ...r, status: "draft" })))} className="rounded-lg border border-ink/20 px-3 py-1.5">Mark all draft</button>
          <button onClick={() => { const next = Math.max(0, ...rows.map((r) => r.age)) + 1; if (next <= 120) c.edit([...rows, { age: next, lagnaHouse: 1, status: "draft", source: "" }]); }} className="rounded-lg border border-ink/20 px-3 py-1.5">＋ Add age</button>
        </div>}>
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead className="sticky top-0 bg-white"><tr><th className={th}>Age</th><th className={th}>House 1 of year = natal house</th><th className={th}>Status</th><th className={th}>Source / note</th><th className={th} /></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.age}>
                  <td className={`${td} font-bold`}>{r.age}</td>
                  <td className={td}><select aria-label={`House for age ${r.age}`} className={`${inputCls} !w-24`} value={r.lagnaHouse} onChange={(e) => upd(r.age, { lagnaHouse: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, k) => <option key={k + 1} value={k + 1}>{k + 1}</option>)}</select></td>
                  <td className={td}><select aria-label={`Status for age ${r.age}`} className={`${inputCls} !w-28 ${r.status === "approved" ? "!border-green-400" : "!border-amber-400"}`} value={r.status} onChange={(e) => upd(r.age, { status: e.target.value as LkAgeRow["status"] })}><option value="draft">draft</option><option value="approved">approved</option></select></td>
                  <td className={td}><input aria-label={`Source for age ${r.age}`} className={inputCls} value={r.source} onChange={(e) => upd(r.age, { source: e.target.value })} placeholder="book / page / edition" /></td>
                  <td className={td}><button aria-label={`Delete age ${r.age}`} onClick={() => c.edit(rows.filter((x) => x.age !== r.age))} className="text-xs font-bold text-red-700">✕</button></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td className={td} colSpan={5}><span className="text-sm text-ink/60">No rows{filter !== "all" ? " in this filter" : " yet — add rows, import a CSV, or generate the unverified draft"}.</span></td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Lal Kitab rules ---------- */
function RulesTab() {
  const c = useCollection<LkRule[]>("lkRules");
  const rows = c.data; const [q, setQ] = useState("");
  if (!rows) return <Notice>Loading…</Notice>;
  const upd = (id: string, p: Partial<LkRule>) => c.edit(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = () => c.edit([{ id: `lk${Date.now().toString(36)}`, planet: "Sun", house: 1, phal: "", upay: "", parhez: "", source: "", status: "draft", enabled: true }, ...rows]);
  const shown = rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const lab = "text-xs font-semibold text-ink/70";
  return (
    <div className="space-y-3">
      <SaveBar {...c} onSave={c.save} onReset={c.reset} extra={<><button onClick={add} className="rounded-lg border border-ink/20 px-3 py-2 text-sm font-bold">＋ Add rule</button><CsvTools k="lkRules" onDone={c.load} /></>} />
      <Notice kind="warn"><b>No Phal / Upay / Parhez are pre-filled.</b> Add only what you can cite. A rule applies when the planet sits in the given Varshphal house (house “Any” = every house). Drafts and disabled rules are hidden from viewers. CSV columns: <code>id,planet,house,phal,upay,parhez,source,status,enabled</code> (planet: Sun…Ketu or Any; house 0 = any).</Notice>
      <input aria-label="Search rules" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search rules…" className={inputCls} />
      {shown.map((r) => (
        <Card key={r.id} title={`${r.planet} · ${r.house ? `house ${r.house}` : "any house"}`} right={
          <div className="flex items-center gap-3 text-xs font-bold">
            <label className="flex items-center gap-1"><input type="checkbox" checked={r.enabled} onChange={(e) => upd(r.id, { enabled: e.target.checked })} /> Enabled</label>
            <button onClick={() => { if (confirm("Delete this rule?")) c.edit(rows.filter((x) => x.id !== r.id)); }} className="text-red-700">Delete</button>
          </div>}>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className={lab}>Planet<select className={`${inputCls} mt-1`} value={r.planet} onChange={(e) => upd(r.id, { planet: e.target.value })}><option>Any</option>{PLANET_NAMES.map((p) => <option key={p}>{p}</option>)}</select></label>
            <label className={lab}>Varshphal house<select className={`${inputCls} mt-1`} value={r.house} onChange={(e) => upd(r.id, { house: Number(e.target.value) })}><option value={0}>Any</option>{Array.from({ length: 12 }, (_, k) => <option key={k + 1} value={k + 1}>{k + 1}</option>)}</select></label>
            <label className={lab}>Status<select className={`${inputCls} mt-1 ${r.status === "approved" ? "!border-green-400" : "!border-amber-400"}`} value={r.status} onChange={(e) => upd(r.id, { status: e.target.value as LkRule["status"] })}><option value="draft">draft</option><option value="approved">approved</option></select></label>
            <label className={lab}>Source (required to approve)<input className={`${inputCls} mt-1`} value={r.source} onChange={(e) => upd(r.id, { source: e.target.value })} placeholder="book, edition, page" /></label>
            <label className={lab}>Phal<textarea rows={3} className={`${inputCls} mt-1`} value={r.phal} onChange={(e) => upd(r.id, { phal: e.target.value })} /></label>
            <label className={lab}>Upay<textarea rows={3} className={`${inputCls} mt-1`} value={r.upay} onChange={(e) => upd(r.id, { upay: e.target.value })} /></label>
            <label className={lab}>Parhez<textarea rows={3} className={`${inputCls} mt-1`} value={r.parhez} onChange={(e) => upd(r.id, { parhez: e.target.value })} /></label>
          </div>
          {r.status === "approved" && !r.source.trim() && <p className="mt-2 text-xs font-bold text-amber-700">Approved without a source — add one so the rule can be traced.</p>}
        </Card>
      ))}
      {rows.length === 0 && <Notice>No rules yet.</Notice>}
    </div>
  );
}

export function AstroAdmin() {
  const [tab, setTab] = useState<Tab>("settings");
  return (
    <div className="min-h-screen bg-cream pb-16">
      <header className="bg-[#8a2020] text-white shadow-md">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-3 px-4 py-3">
          <h1 className="text-lg font-extrabold">Advanced Astrology · Admin</h1>
          <nav className="ml-auto flex gap-2 text-xs font-bold">
            <a href="/prescription-pad/astro" className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25">← Modules</a>
            <a href="/prescription-pad/admin" className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25">Prescription admin</a>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1120px] space-y-4 px-3 pt-4">
        <Tabs value={tab} onChange={setTab} tabs={[["settings", "Settings"], ["kpEvents", "KP event rules"], ["lkAgeMap", "Lal Kitab age map"], ["lkRules", "Lal Kitab rules"]]} />
        {tab === "settings" && <SettingsTab />}
        {tab === "kpEvents" && <KpEventsTab />}
        {tab === "lkAgeMap" && <AgeMapTab />}
        {tab === "lkRules" && <RulesTab />}
      </main>
    </div>
  );
}
