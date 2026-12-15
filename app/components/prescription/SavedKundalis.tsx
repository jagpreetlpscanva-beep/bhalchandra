"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell, PAD, EYEBROW } from "./DashboardShell";

type Rec = { id: string; patientName: string; mobile: string; gender: string; dob: string; tob: string; place: string; mahadasha?: string; antardasha?: string; createdAt: string; kundali?: { ascendant?: string; sign?: string } | null };

const GENDER: Record<string, string> = { "पुरुष": "Male", "स्त्री": "Female", "अन्य": "Other" };
const dmy = (ymd: string) => { const [y, m, d] = (ymd || "").split("-"); return y && m && d ? `${d}/${m}/${y}` : ymd || "—"; };

/** Every saved kundali, newest first. Click a card → opens it in the prescription pad. */
export function SavedKundalis() {
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/prescriptions?all=1").then((r) => r.json())
      .then((j) => setRecs(Array.isArray(j.consultations) ? j.consultations.filter((c: Rec) => c.dob || c.kundali) : []))
      .catch(() => { setErr("Could not load saved kundalis."); setRecs([]); });
  }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (recs ?? []).filter((c) => !t || `${c.patientName} ${c.mobile} ${c.place}`.toLowerCase().includes(t));
  }, [recs, q]);

  return (
    <DashboardShell active="Saved Kundalis">
      <p className={`${EYEBROW} text-[#6b5446]`}>All kundalis</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-bold sm:text-5xl">Saved Kundalis</h1>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile, place…" aria-label="Search kundalis" className="w-full rounded-2xl border border-[#e7d6c0] bg-white px-5 py-3 text-sm outline-none focus:border-[#8b2222] sm:w-72" />
      </div>
      <p className="mt-3 text-sm text-[#6b5446]">{recs ? `${list.length} kundali${list.length === 1 ? "" : "s"}` : "Loading…"} · click one to open it in the prescription pad</p>
      {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <li key={c.id}>
            <a href={`${PAD}?open=${encodeURIComponent(c.id)}`} className="block h-full rounded-3xl border border-[#ecdcc9] bg-white p-6 transition hover:border-[#c8902c] hover:shadow-[0_14px_36px_-20px_rgba(61,40,23,0.45)]">
              <div className="flex items-start justify-between gap-3">
                <p className="font-serif text-xl font-bold">{c.patientName}</p>
                {c.gender && <span className="rounded-full bg-[#fdf1d8] px-3 py-1 text-xs font-semibold text-[#82591a]">{GENDER[c.gender] ?? c.gender}</span>}
              </div>
              <dl className="mt-4 space-y-1.5 text-sm text-[#5a4538]">
                <div className="flex gap-2"><dt className="w-14 shrink-0 text-[#8a7766]">Born</dt><dd>{dmy(c.dob)} · {c.tob || "—"}</dd></div>
                <div className="flex gap-2"><dt className="w-14 shrink-0 text-[#8a7766]">Place</dt><dd>{c.place || "—"}</dd></div>
                {(c.mahadasha || c.antardasha) && <div className="flex gap-2"><dt className="w-14 shrink-0 text-[#8a7766]">Dasha</dt><dd>{[c.mahadasha, c.antardasha].filter(Boolean).join(" / ")}</dd></div>}
                {c.mobile && <div className="flex gap-2"><dt className="w-14 shrink-0 text-[#8a7766]">Mobile</dt><dd>{c.mobile}</dd></div>}
              </dl>
              <p className="mt-4 flex items-center justify-between text-xs text-[#8a7766]">
                <span>Saved {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                <span className="font-semibold text-[#8b2222]">Open →</span>
              </p>
            </a>
          </li>
        ))}
      </ul>
      {recs && list.length === 0 && !err && <p className="mt-8 rounded-3xl border border-dashed border-[#e0cdb3] bg-white/60 p-8 text-center text-sm text-[#6b5446]">No saved kundalis found.</p>}
    </DashboardShell>
  );
}
