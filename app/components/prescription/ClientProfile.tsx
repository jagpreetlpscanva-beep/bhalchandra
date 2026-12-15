"use client";

import { useEffect, useMemo, useState } from "react";
import { CITIES } from "@/lib/calculators";
import { computeKundli, chartSvgDataUri } from "@/lib/vedic";
import { clientKeyOf } from "@/lib/clientKey";
import type { ClientProfile as Profile, FamilyMember } from "@/lib/clientProfiles";
import { DashboardShell, PAD, EYEBROW } from "./DashboardShell";

type Gem = { planet: string; stone: string; weight: string; metal: string; finger: string; day: string; carat?: string; grade?: string; rateLabel?: string; price?: number };
type Row = { planet: string; remedies: string[]; notes: string; remedyCounts?: Record<string, string> };
type Rec = {
  id: string; patientName: string; mobile: string; gender: string; dob: string; tob: string; place: string; astrologer: string;
  mahadasha: string; antardasha: string; pratyantar: string; dosha: string; yog: string; kundali: unknown;
  rows: Row[]; gemstones: Gem[]; anushthan?: { title: string; purpose: string; dakshina: string }[]; notes: string; createdAt: string;
};
type Kundli = ReturnType<typeof computeKundli>;

const GENDER: Record<string, string> = { "पुरुष": "Male", "स्त्री": "Female", "अन्य": "Other" };
const RELATIONS = ["Spouse", "Father", "Mother", "Son", "Daughter", "Brother", "Sister", "Grandparent", "Other"];
const PRESET_TAGS = ["VIP", "Follow-up", "New", "Regular", "Important", "Payment pending"];
const BIRTH_LS = "tathastu_astro_birth_v1";
const dmy = (ymd: string) => { const [y, m, d] = (ymd || "").split("-"); return y && m && d ? `${d}/${m}/${y}` : ""; };
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export const tagCls = (t: string) => /vip/i.test(t) ? "bg-[#deb35a] text-[#3a1210]" : /follow/i.test(t) ? "bg-sky-100 text-sky-900" : /pending|due/i.test(t) ? "bg-red-100 text-red-800" : "bg-[#f1e6d5] text-[#5a4538]";

function kundliFor(dob: string, tob: string, place: string): { k: Kundli | null; placeFound: boolean } {
  if (!dob || !tob) return { k: null, placeFound: true };
  const [y, m, d] = dob.split("-").map(Number); const [hh, mm] = tob.split(":").map(Number);
  const found = CITIES.find((c) => c.name.toLowerCase() === (place || "").toLowerCase());
  const city = found ?? CITIES.find((c) => c.name === "Lucknow") ?? CITIES[0];
  try { return { k: computeKundli({ day: d, month: m, year: y, hour: hh, min: mm, lat: city.lat, lon: city.lon, tzone: city.tzone }), placeFound: !!found || !place }; }
  catch { return { k: null, placeFound: true }; }
}
/** Hand the birth details to the Chart / Yog / Dasha / Dosha / Ashtakvarg / KP pages. */
function openTool(path: string, dob: string, tob: string, place: string) {
  try { localStorage.setItem(BIRTH_LS, JSON.stringify({ dob, tob, place, custom: false, lat: "", lon: "", tzone: "5.5" })); } catch { /* ignore */ }
  window.location.href = `${PAD}/${path}`;
}
const padLink = (n: { name: string; gender?: string; dob?: string; tob?: string; place?: string }) => {
  const q = new URLSearchParams();
  q.set("name", n.name); if (n.gender) q.set("gender", n.gender); if (n.dob) q.set("dob", n.dob); if (n.tob) q.set("tob", n.tob); if (n.place) q.set("place", n.place);
  return `${PAD}?${q.toString()}`;
};

const card = "rounded-3xl border border-[#ecdcc9] bg-white p-5 shadow-sm";
const h2 = "font-serif text-xl font-bold text-[#3a1210]";
const input = "w-full rounded-xl border border-[#e7d6c0] bg-white px-3 py-2 text-sm outline-none focus:border-[#8b2222]";
const btn = "rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-60";

export function ClientProfile({ clientKey }: { clientKey: string }) {
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [err, setErr] = useState("");
  const [status, setStatus] = useState("");
  const [notes, setNotes] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!clientKey) { setRecs([]); return; }
    Promise.all([
      fetch("/api/prescriptions?all=1").then((r) => r.json()),
      fetch(`/api/clients/profile?key=${encodeURIComponent(clientKey)}`).then((r) => r.json()),
    ]).then(([a, b]) => {
      const mine = (Array.isArray(a.consultations) ? (a.consultations as Rec[]) : []).filter((r) => clientKeyOf(r) === clientKey);
      setRecs(mine);
      if (mine[0]) setOpen({ [mine[0].id]: true });
      if (b.profile) { setProfile(b.profile); setNotes(b.profile.notes || ""); } else setErr(b.error || "Could not load notes and tags.");
    }).catch(() => { setRecs([]); setErr("Could not load this client."); });
  }, [clientKey]);

  async function save(patch: Partial<Pick<Profile, "tags" | "notes" | "family">>) {
    if (!profile) return;
    const next = { ...profile, ...patch };
    setProfile(next); setStatus("Saving…");
    try {
      const r = await fetch("/api/clients/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: clientKey, tags: next.tags, notes: next.notes, family: next.family }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.detail || j.error || "Save failed");
      setProfile(j.profile); setStatus("Saved ✓"); setTimeout(() => setStatus(""), 2000);
    } catch (e) { setStatus(""); setErr(e instanceof Error ? e.message : "Save failed"); }
  }

  const latest = recs?.[0];
  const withBirth = recs?.find((r) => r.dob && r.tob) ?? latest;
  // always recalculate: the kundali saved inside a prescription has a different shape and can be incomplete
  const computed = useMemo(() => (withBirth ? kundliFor(withBirth.dob, withBirth.tob, withBirth.place) : { k: null, placeFound: true }), [withBirth]);
  const k = computed.k;

  if (recs === null) return <DashboardShell active="Client Records"><p className="text-[#6b5446]">Loading…</p></DashboardShell>;
  if (!latest) return (
    <DashboardShell active="Client Records">
      <p className="text-[#6b5446]">Client not found.</p>
      <a href={`${PAD}/clients`} className="mt-3 inline-block font-semibold text-[#8b2222] underline">← Back to Clients</a>
    </DashboardShell>
  );

  const tags = profile?.tags ?? [];
  const addTag = (t: string) => { const x = t.trim(); if (!x || tags.some((y) => y.toLowerCase() === x.toLowerCase())) return; void save({ tags: [...tags, x] }); setTagInput(""); };
  const tools: [string, string][] = [["chart", "Chart"], ["yog", "Yog"], ["dosha", "Dosha"], ["dasha", "Dasha"], ["ashtakvarg", "Ashtakvarg"], ["kp", "KP"]];

  return (
    <DashboardShell active="Client Records" astro={!!k}>
      <div className="mx-auto max-w-[1100px] space-y-5">
        <a href={`${PAD}/clients`} className="text-sm font-semibold text-[#8b2222] hover:underline">← All clients</a>

        {/* header */}
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className={`${EYEBROW} text-[#6b5446]`}>Client profile</p>
              <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">{latest.patientName}</h1>
              <p className="mt-1 text-sm text-[#5a4538]">{latest.mobile || "No mobile"} · {GENDER[latest.gender] ?? (latest.gender || "—")}</p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#5a4538]">
                <span><b>Born:</b> {withBirth?.dob ? dmy(withBirth.dob) : "—"}</span>
                <span><b>Time:</b> {withBirth?.tob || "—"}</span>
                <span><b>Place:</b> {withBirth?.place || "—"}</span>
              </div>
              <p className="mt-2 text-sm text-[#5a4538]">{recs.length} visit{recs.length === 1 ? "" : "s"} · first {day(recs[recs.length - 1].createdAt)} · last {day(latest.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={padLink({ name: latest.patientName, gender: withBirth?.gender, dob: withBirth?.dob, tob: withBirth?.tob, place: withBirth?.place })} className={`${btn} bg-[#8b2222] text-white hover:bg-[#701c1c]`}>＋ New prescription</a>
              <a href={`${PAD}?open=${encodeURIComponent(latest.id)}`} className={`${btn} border border-[#e7d6c0] bg-white text-[#5a4538] hover:border-[#c8902c]`}>Open latest</a>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Tags">
            {tags.map((t) => (
              <span key={t} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${tagCls(t)}`}>{t}
                <button type="button" aria-label={`Remove tag ${t}`} onClick={() => save({ tags: tags.filter((x) => x !== t) })} className="opacity-60 hover:opacity-100">✕</button></span>
            ))}
            {!tags.length && <span className="text-xs text-[#8a7766]">No tags yet</span>}
          </div>
        </section>

        {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}

        {/* kundali */}
        <section className={card}>
          <h2 className={h2}>Birth details & Kundali</h2>
          {!k ? <p className="mt-3 text-sm text-[#6b5446]">Birth date and time are missing for this client, so the kundali cannot be drawn. Open a prescription and fill them in.</p> : (
            <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,360px)_1fr]">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#8b2222]">Lagna (D1)</p><img src={chartSvgDataUri(k, "D1", "#a01414")} alt="Lagna kundali" className="w-full rounded-xl border border-[#ecdcc9]" /></div>
                <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#8b2222]">Navamsa (D9)</p><img src={chartSvgDataUri(k, "D9", "#a01414")} alt="Navamsa kundali" className="w-full rounded-xl border border-[#ecdcc9]" /></div>
              </div>
              <div className="min-w-0 space-y-3 text-sm">
                <div className="grid gap-2 sm:grid-cols-2">
                  {[["Lagna", k.ascendant], ["Rashi (Moon)", k.sign], ["Nakshatra", `${k.nakshatra} · pada ${k.charan}`], ["Now running", `${k.dasha.mahadasha} / ${k.dasha.antardasha}`], ["Dosha", k.doshaStr], ["Yog", k.yogStr]].map(([a, b]) => (
                    <div key={a} className="rounded-xl bg-[#faf3e7] px-3 py-2"><p className="text-[11px] font-bold uppercase tracking-wide text-[#8a7766]">{a}</p><p className="font-semibold">{b}</p></div>
                  ))}
                </div>
                <div className="overflow-x-auto"><table className="w-full min-w-[420px] border-collapse text-left">
                  <thead><tr className="border-b border-[#ecdcc9] text-xs uppercase text-[#8a7766]"><th className="py-1.5 pr-2">Planet</th><th className="pr-2">Sign</th><th className="pr-2">House</th><th>Nakshatra</th></tr></thead>
                  <tbody>{k.planets.map((p) => (<tr key={p.name} className="border-b border-[#f1e6d5]"><td className="py-1.5 pr-2 font-bold" style={{ color: p.color }}>{p.name}{p.retro ? " ᴿ" : ""}</td><td className="pr-2">{p.sign}</td><td className="pr-2">{p.house}</td><td>{p.nakshatra}</td></tr>))}</tbody>
                </table></div>
                {!computed.placeFound && <p className="text-xs text-amber-800">Birth place “{withBirth?.place}” is not in the city list — Lucknow coordinates were used for this chart.</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {tools.map(([p, l]) => <button key={p} type="button" onClick={() => openTool(p, withBirth!.dob, withBirth!.tob, withBirth!.place)} className={`${btn} border border-[#e7d6c0] bg-white text-[#5a4538] hover:border-[#c8902c]`}>{l} →</button>)}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* tags + notes */}
        <section className={card}>
          <h2 className={h2}>Tags & notes</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESET_TAGS.map((t) => { const on = tags.some((x) => x.toLowerCase() === t.toLowerCase()); return (
              <button key={t} type="button" aria-pressed={on} onClick={() => (on ? save({ tags: tags.filter((x) => x.toLowerCase() !== t.toLowerCase()) }) : addTag(t))} className={`rounded-full px-3 py-1 text-xs font-bold ${on ? tagCls(t) : "border border-[#e7d6c0] text-[#5a4538] hover:border-[#c8902c]"}`}>{on ? "✓ " : "+ "}{t}</button>
            ); })}
          </div>
          <div className="mt-3 flex gap-2 sm:max-w-sm">
            <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(tagInput); } }} maxLength={24} placeholder="Custom tag…" aria-label="Custom tag" className={input} />
            <button type="button" onClick={() => addTag(tagInput)} className={`${btn} bg-[#deb35a] text-[#2b1408]`}>Add</button>
          </div>
          <label htmlFor="cp-notes" className="mt-4 block text-xs font-bold uppercase tracking-wide text-[#8b2222]">Private notes (not printed on prescriptions)</label>
          <textarea id="cp-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} placeholder="Family situation, concerns, what was promised, next follow-up date…" className={`${input} mt-1`} />
          <div className="mt-2 flex items-center gap-3">
            <button type="button" disabled={!profile || notes === (profile.notes || "")} onClick={() => save({ notes })} className={`${btn} bg-[#8b2222] text-white hover:bg-[#701c1c]`}>Save notes</button>
            <span role="status" className="text-sm text-emerald-700">{status}</span>
          </div>
        </section>

        {/* family */}
        <FamilySection family={profile?.family ?? []} onChange={(family) => save({ family })} disabled={!profile} />

        {/* history */}
        <section className={card}>
          <h2 className={h2}>Prescription history <span className="text-base font-normal text-[#8a7766]">({recs.length})</span></h2>
          <ul className="mt-4 space-y-3">
            {recs.map((r) => {
              const isOpen = !!open[r.id];
              const rems = (r.rows || []).filter((x) => x.planet && x.remedies?.length);
              const gems = (r.gemstones || []).filter((g) => g.stone);
              return (
                <li key={r.id} className="rounded-2xl border border-[#ecdcc9]">
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen({ ...open, [r.id]: !isOpen })} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left">
                    <span className="font-bold text-[#3a1210]">{isOpen ? "▾" : "▸"} {when(r.createdAt)}</span>
                    <span className="text-xs text-[#6b5446]">{rems.length} upay · {gems.length} ratna{r.anushthan?.length ? ` · ${r.anushthan.length} anushthan` : ""}</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-3 border-t border-[#f1e6d5] px-4 py-4 text-sm">
                      {(r.mahadasha || r.dosha || r.yog) && <p className="text-[#5a4538]">{r.mahadasha && <><b>Dasha:</b> {r.mahadasha}{r.antardasha ? ` / ${r.antardasha}` : ""}{r.pratyantar ? ` / ${r.pratyantar}` : ""} · </>}{r.dosha && <><b>Dosha:</b> {r.dosha} · </>}{r.yog && <><b>Yog:</b> {r.yog}</>}</p>}
                      {rems.length > 0 && (
                        <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#8b2222]">Upay</p>
                          <ul className="space-y-1">{rems.map((x, i) => (
                            <li key={i} className="rounded-lg bg-[#faf3e7] px-3 py-2"><b>{x.planet}:</b> {x.remedies.map((t) => (x.remedyCounts?.[t] ? `${t} (${x.remedyCounts[t]})` : t)).join(", ")}{x.notes && <span className="block text-xs text-[#6b5446]">{x.notes}</span>}</li>
                          ))}</ul></div>
                      )}
                      {gems.length > 0 && (
                        <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#8b2222]">Ratna</p>
                          <ul className="space-y-1">{gems.map((g, i) => (
                            <li key={i} className="rounded-lg bg-[#fff6e0] px-3 py-2"><b>{g.planet}</b> → {g.stone}{[g.weight, g.metal, g.finger, g.day].filter(Boolean).map((v) => ` · ${v}`).join("")}{g.price ? ` · ₹${g.price.toLocaleString("en-IN")}` : g.rateLabel ? ` · ${g.rateLabel}` : ""}</li>
                          ))}</ul></div>
                      )}
                      {r.anushthan && r.anushthan.length > 0 && (
                        <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#8b2222]">Anushthan</p>
                          <ul className="list-disc pl-5">{r.anushthan.map((a, i) => <li key={i}>{a.title}{a.purpose ? ` — ${a.purpose}` : ""}{a.dakshina ? ` (दक्षिणा ${a.dakshina})` : ""}</li>)}</ul></div>
                      )}
                      {r.notes && <p><b>Notes:</b> {r.notes}</p>}
                      {!rems.length && !gems.length && !r.notes && <p className="text-[#8a7766]">No upay or ratna were saved on this visit.</p>}
                      <a href={`${PAD}?open=${encodeURIComponent(r.id)}`} className="inline-block font-semibold text-[#8b2222] underline">Open this prescription →</a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </DashboardShell>
  );
}

/* ---------------- family members ---------------- */

const blank = (): FamilyMember => ({ id: "", name: "", relation: "Spouse", gender: "", dob: "", tob: "", place: "", mobile: "", notes: "" });

function FamilySection({ family, onChange, disabled }: { family: FamilyMember[]; onChange: (f: FamilyMember[]) => void; disabled: boolean }) {
  const [form, setForm] = useState<FamilyMember | null>(null);
  const set = (p: Partial<FamilyMember>) => setForm((f) => (f ? { ...f, ...p } : f));
  const submit = () => {
    if (!form || !form.name.trim()) return;
    const id = form.id || `fam-${Date.now().toString(36)}`;
    onChange(family.some((m) => m.id === id) ? family.map((m) => (m.id === id ? { ...form, id } : m)) : [...family, { ...form, id }]);
    setForm(null);
  };
  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={h2}>Family members <span className="text-base font-normal text-[#8a7766]">({family.length})</span></h2>
        {!form && <button type="button" disabled={disabled} onClick={() => setForm(blank())} className={`${btn} bg-[#8b2222] text-white hover:bg-[#701c1c]`}>＋ Add family member</button>}
      </div>

      {form && (
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-4 grid gap-3 rounded-2xl bg-[#faf3e7] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-[#5a4538] lg:col-span-2">Name *<input required value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={80} className={`${input} mt-1`} /></label>
          <label className="text-xs font-semibold text-[#5a4538]">Relation<select value={form.relation} onChange={(e) => set({ relation: e.target.value })} className={`${input} mt-1`}>{RELATIONS.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="text-xs font-semibold text-[#5a4538]">Gender<select value={form.gender} onChange={(e) => set({ gender: e.target.value })} className={`${input} mt-1`}><option value="">—</option>{Object.keys(GENDER).map((g) => <option key={g} value={g}>{GENDER[g]}</option>)}</select></label>
          <label className="text-xs font-semibold text-[#5a4538]">Date of birth<input type="date" value={form.dob} onChange={(e) => set({ dob: e.target.value })} className={`${input} mt-1`} /></label>
          <label className="text-xs font-semibold text-[#5a4538]">Time of birth<input type="time" value={form.tob} onChange={(e) => set({ tob: e.target.value })} className={`${input} mt-1`} /></label>
          <label className="text-xs font-semibold text-[#5a4538]">Place of birth<input list="cp-cities" value={form.place} onChange={(e) => set({ place: e.target.value })} maxLength={80} className={`${input} mt-1`} /></label>
          <label className="text-xs font-semibold text-[#5a4538]">Mobile (optional)<input inputMode="tel" value={form.mobile} onChange={(e) => set({ mobile: e.target.value })} maxLength={20} className={`${input} mt-1`} /></label>
          <label className="text-xs font-semibold text-[#5a4538] sm:col-span-2 lg:col-span-4">Note<input value={form.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={300} className={`${input} mt-1`} /></label>
          <datalist id="cp-cities">{CITIES.map((c) => <option key={c.name} value={c.name} />)}</datalist>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button type="submit" className={`${btn} bg-[#8b2222] text-white hover:bg-[#701c1c]`}>{family.some((m) => m.id === form.id) ? "Update member" : "Add member"}</button>
            <button type="button" onClick={() => setForm(null)} className={`${btn} border border-[#e7d6c0] bg-white text-[#5a4538]`}>Cancel</button>
          </div>
        </form>
      )}

      {family.length === 0 && !form && <p className="mt-3 text-sm text-[#6b5446]">No family members added yet. Add spouse, parents or children to keep their birth details together.</p>}
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {family.map((m) => {
          const { k } = kundliFor(m.dob, m.tob, m.place);
          return (
            <li key={m.id} className="rounded-2xl border border-[#ecdcc9] p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-bold text-[#3a1210]">{m.name} <span className="rounded-full bg-[#f1e6d5] px-2 py-0.5 text-[11px] font-bold text-[#5a4538]">{m.relation}</span></p>
                  <p className="text-[#5a4538]">{m.gender ? `${GENDER[m.gender]} · ` : ""}{m.dob ? dmy(m.dob) : "DOB —"} · {m.tob || "—"} · {m.place || "—"}{m.mobile ? ` · ${m.mobile}` : ""}</p>
                  {k && <p className="mt-1 text-[#5a4538]"><b>Lagna:</b> {k.ascendant} · <b>Rashi:</b> {k.sign} · <b>Nakshatra:</b> {k.nakshatra}</p>}
                  {m.notes && <p className="mt-1 text-xs text-[#6b5446]">{m.notes}</p>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={padLink({ name: m.name, gender: m.gender, dob: m.dob, tob: m.tob, place: m.place })} className="rounded-lg bg-[#8b2222] px-3 py-1.5 text-xs font-semibold text-white">New prescription</a>
                {m.dob && m.tob && <button type="button" onClick={() => openTool("chart", m.dob, m.tob, m.place || "Lucknow")} className="rounded-lg border border-[#e7d6c0] px-3 py-1.5 text-xs font-semibold text-[#5a4538]">Chart</button>}
                <button type="button" onClick={() => setForm(m)} className="rounded-lg border border-[#e7d6c0] px-3 py-1.5 text-xs font-semibold text-[#5a4538]">Edit</button>
                <button type="button" onClick={() => { if (window.confirm(`Remove ${m.name}?`)) onChange(family.filter((x) => x.id !== m.id)); }} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700">Remove</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
