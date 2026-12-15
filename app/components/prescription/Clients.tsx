"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardShell, PAD, EYEBROW } from "./DashboardShell";
import { clientKeyOf } from "@/lib/clientKey";
import { tagCls } from "./ClientProfile";

type Rec = { id: string; patientName: string; mobile: string; gender: string; dob: string; tob: string; place: string; createdAt: string };
type Client = { key: string; name: string; mobile: string; gender: string; dob: string; tob: string; place: string; visits: number; lastId: string; last: string };

const GENDER: Record<string, string> = { "पुरुष": "Male", "स्त्री": "Female", "अन्य": "Other" };
const GENDER_IN: Record<string, string> = { male: "पुरुष", m: "पुरुष", female: "स्त्री", f: "स्त्री", other: "अन्य", o: "अन्य" };
const dmy = (ymd: string) => { const [y, m, d] = (ymd || "").split("-"); return y && m && d ? `${d}/${m}/${y}` : ""; };
const HEAD = ["Name", "Mobile", "Gender", "Date of Birth", "Time of Birth", "Place of Birth"];

/** one client per mobile number (else per name + birth date); newest record wins for the details */
function groupClients(recs: Rec[]): Client[] {
  const map = new Map<string, Client>();
  for (const r of recs) { // recs arrive newest first
    const key = clientKeyOf(r);
    const c = map.get(key);
    if (c) { c.visits++; continue; }
    map.set(key, { key, name: r.patientName, mobile: r.mobile, gender: r.gender, dob: r.dob, tob: r.tob, place: r.place, visits: 1, lastId: r.id, last: r.createdAt });
  }
  return [...map.values()];
}

/* ---- minimal CSV (quotes, commas, newlines) ---- */
const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
function toIsoDate(s: string): string {
  const v = s.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}
function toTime(s: string): string {
  const m = s.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!m) return "";
  let h = +m[1]; if (m[3]) { const pm = m[3].toLowerCase() === "pm"; h = (h % 12) + (pm ? 12 : 0); }
  return h < 24 ? `${String(h).padStart(2, "0")}:${m[2]}` : "";
}
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Clients() {
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tags, setTags] = useState<Record<string, string[]>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => fetch("/api/prescriptions?all=1").then((r) => r.json()).then((j) => setRecs(Array.isArray(j.consultations) ? j.consultations : [])).catch(() => { setRecs([]); setMsg({ ok: false, text: "Could not load clients." }); });
  useEffect(() => { load(); fetch("/api/clients/profile?tags=1").then((r) => r.json()).then((j) => j.tags && setTags(j.tags)).catch(() => {}); }, []);

  const clients = useMemo(() => groupClients(recs ?? []), [recs]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return clients.filter((c) => !t || `${c.name} ${c.mobile} ${c.place}`.toLowerCase().includes(t));
  }, [clients, q]);

  const exportCsv = () => {
    const lines = [[...HEAD, "Visits", "Last Visit"].map(esc).join(",")];
    for (const c of clients) lines.push([c.name, c.mobile, GENDER[c.gender] ?? c.gender, dmy(c.dob), c.tob, c.place, String(c.visits), c.last.slice(0, 10)].map(esc).join(","));
    download(`clients-${new Date().toISOString().slice(0, 10)}.csv`, lines.join("\r\n"));
  };
  const template = () => download("clients-import-template.csv", [HEAD.join(","), "Ravi Sharma,9876543210,Male,12/05/1990,10:30,Lucknow"].join("\r\n"));

  const onImport = async (file: File) => {
    setMsg(null); setBusy(true);
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) throw new Error("File is empty — use the template for the format.");
      const head = rows[0].map((h) => h.trim().toLowerCase());
      const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
      const iName = col("name", "client name", "patientname"), iMob = col("mobile", "phone");
      if (iName < 0) throw new Error('A "Name" column is required.');
      const iG = col("gender"), iD = col("date of birth", "dob"), iT = col("time of birth", "tob"), iP = col("place of birth", "place");
      const have = new Set(clients.map((c) => c.key));
      const todo: Record<string, string>[] = []; let skipped = 0;
      for (const r of rows.slice(1, 501)) {
        const name = (r[iName] || "").trim(); if (!name) { skipped++; continue; }
        const mobile = iMob >= 0 ? (r[iMob] || "").trim() : "";
        const dob = iD >= 0 ? toIsoDate(r[iD] || "") : "";
        const key = mobile.replace(/\D/g, "") || `${name.toLowerCase()}|${dob}`;
        if (have.has(key)) { skipped++; continue; }
        have.add(key);
        const g = iG >= 0 ? (r[iG] || "").trim() : "";
        todo.push({ patientName: name, mobile, gender: GENDER_IN[g.toLowerCase()] ?? (Object.keys(GENDER).includes(g) ? g : ""), dob, tob: iT >= 0 ? toTime(r[iT] || "") : "", place: iP >= 0 ? (r[iP] || "").trim() : "" });
      }
      let added = 0, failed = 0;
      for (let i = 0; i < todo.length; i += 5) {
        const res = await Promise.all(todo.slice(i, i + 5).map((b) => fetch("/api/prescriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.ok).catch(() => false)));
        res.forEach((ok) => (ok ? added++ : failed++));
      }
      setMsg({ ok: failed === 0, text: `${added} client${added === 1 ? "" : "s"} imported${skipped ? `, ${skipped} skipped (blank or already exist)` : ""}${failed ? `, ${failed} failed` : ""}.` });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Import failed." });
    } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const btn = "rounded-xl px-5 py-3 text-sm font-semibold transition disabled:opacity-60";
  return (
    <DashboardShell active="Client Records">
      <p className={`${EYEBROW} text-[#6b5446]`}>Your people</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-bold sm:text-5xl">Clients</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportCsv} disabled={!clients.length} className={`${btn} bg-[#8b2222] text-white hover:bg-[#701c1c]`}>⬇ Export CSV</button>
          <button onClick={() => fileRef.current?.click()} disabled={busy} className={`${btn} bg-[#deb35a] text-[#2b1408] hover:bg-[#e8c070]`}>{busy ? "Importing…" : "⬆ Import CSV"}</button>
          <button onClick={template} className={`${btn} border border-[#e7d6c0] bg-white text-[#5a4538] hover:border-[#c8902c]`}>Template</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); }} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#6b5446]">{recs ? `${list.length} client${list.length === 1 ? "" : "s"}` : "Loading…"} · click a client to open their profile</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile, place…" aria-label="Search clients" className="w-full rounded-2xl border border-[#e7d6c0] bg-white px-5 py-3 text-sm outline-none focus:border-[#8b2222] sm:w-72" />
      </div>
      {msg && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}

      <div className="mt-6 overflow-x-auto rounded-3xl border border-[#ecdcc9] bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-[#ecdcc9] text-xs uppercase tracking-wider text-[#8a7766]">
            <tr>{["Name", "Mobile", "Gender", "Birth details", "Visits", "Last visit", ""].map((h) => <th key={h} className="px-5 py-4 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-[#f1e6d5]">
            {list.map((c) => (
              <tr key={c.key} className="cursor-pointer transition hover:bg-[#fffaf0]" onClick={() => { window.location.href = `${PAD}/clients/profile?key=${encodeURIComponent(c.key)}`; }}>
                <td className="px-5 py-4 font-semibold"><a href={`${PAD}/clients/profile?key=${encodeURIComponent(c.key)}`}>{c.name}</a>{(tags[c.key] ?? []).length > 0 && <span className="mt-1 flex flex-wrap gap-1">{tags[c.key].map((t) => <span key={t} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tagCls(t)}`}>{t}</span>)}</span>}</td>
                <td className="px-5 py-4">{c.mobile || "—"}</td>
                <td className="px-5 py-4">{GENDER[c.gender] ?? (c.gender || "—")}</td>
                <td className="px-5 py-4 text-[#5a4538]">{c.dob ? `${dmy(c.dob)} · ${c.tob || "—"} · ${c.place || "—"}` : "—"}</td>
                <td className="px-5 py-4">{c.visits}</td>
                <td className="px-5 py-4 text-[#5a4538]">{new Date(c.last).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td>
                <td className="px-5 py-4"><a href={`${PAD}?open=${encodeURIComponent(c.lastId)}`} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-xs font-semibold text-[#8b2222] underline">Latest Rx</a></td>
              </tr>
            ))}
            {recs && list.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-[#6b5446]">No clients yet. Import a CSV or save a prescription.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-[#8a7766]">Import columns: Name, Mobile, Gender, Date of Birth (DD/MM/YYYY), Time of Birth (HH:MM), Place of Birth. Existing clients are skipped.</p>
    </DashboardShell>
  );
}
