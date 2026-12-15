"use client";

import { useState } from "react";
import type { KpChart, EventResult, HouseSignificators, PlanetSignification, RulingPlanets, PlanetEventRow } from "@/lib/astro/kp";
import { BirthFormCard, Card, Notice, Pills, Tabs, PLANET_UI_COLOR, birthBody, birthError, postJson, td, th, useBirth, inputCls } from "./shared";

type Resp = { ok: true; place: string; chart: KpChart; significators: HouseSignificators[]; significations: PlanetSignification[]; ruling: RulingPlanets; events: EventResult[] };
type Tab = "planets" | "cusps" | "sig" | "ruling" | "events";

const P = ({ n }: { n: string }) => <span className="font-bold" style={{ color: PLANET_UI_COLOR[n] }}>{n}</span>;
const PL = ({ list }: { list: string[] }) => list.length ? <>{list.map((n, i) => <span key={n}>{i > 0 && ", "}<P n={n} /></span>)}</> : <span className="text-ink/40">—</span>;
const nowLocal = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };

export function KpView() {
  const [birth, setBirth] = useBirth();
  const [rahu, setRahu] = useState<"mean" | "true" | "">("");
  const [rulingAt, setRulingAt] = useState("");
  const [data, setData] = useState<Resp | null>(null);
  const [tab, setTab] = useState<Tab>("planets");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  async function run(over: { rahu?: "mean" | "true"; rulingAt?: string } = {}) {
    const e = birthError(birth); if (e) { setError(e); return; }
    setError(""); setBusy(true);
    const rh = over.rahu ?? rahu, at = over.rulingAt ?? rulingAt;
    try {
      const r = await postJson<Resp>("/api/astro/kp", { ...birthBody(birth), ...(rh ? { rahu: rh } : {}), ...(at ? { rulingAt: at } : {}) });
      setData(r); setRahu(r.chart.rahuMode);
      if (!rulingAt) setRulingAt(nowLocal());
    } catch (err) { setError(err instanceof Error ? err.message : "Could not calculate."); }
    finally { setBusy(false); }
  }

  const c = data?.chart;
  const verdictCls = (v: string) => v === "Favourable" ? "bg-green-100 text-green-800" : v === "Unfavourable" ? "bg-red-100 text-red-800" : v === "Mixed" ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-700";

  return (
    <div className="space-y-4">
      <BirthFormCard value={birth} onChange={setBirth} onSubmit={() => run()} busy={busy} submitLabel="Generate KP chart">
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs font-semibold text-ink/70">Rahu</span>
          <Pills label="Rahu type" value={(rahu || "mean") as "mean" | "true"} options={[["mean", "Mean (default)"], ["true", "True"]]}
            onChange={(v) => { setRahu(v); if (data) run({ rahu: v }); }} />
        </div>
      </BirthFormCard>
      {error && <Notice kind="error">{error}</Notice>}
      {!c && !error && <Notice>Enter birth details to build the KP chart: Krishnamurti ayanamsa, Placidus cusps, sub-lords, significators, ruling planets and event analysis.</Notice>}

      {c && data && (
        <>
          <div className="flex flex-wrap gap-2 text-xs">
            {[`${c.ayanamsaName} ayanamsa ${c.ayanamsa.toFixed(4)}°`, `${c.houseSystem} cusps`, `${c.rahuMode === "mean" ? "Mean" : "True"} Rahu · Ketu = Rahu + 180°`, data.place].map((t) => <span key={t} className="rounded-full bg-champagne px-3 py-1 font-semibold text-ink/80">{t}</span>)}
          </div>
          <Tabs value={tab} onChange={setTab} tabs={[["planets", "Planets"], ["cusps", "Cusps"], ["sig", "Significators"], ["ruling", "Ruling planets"], ["events", "Event prediction"]]} />

          {tab === "planets" && (
            <Card title="Planetary table">
              <div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse">
                <thead><tr><th className={th}>Planet</th><th className={th}>Longitude</th><th className={th}>Sign</th><th className={th}>Nakshatra</th><th className={th}>House</th><th className={th}>Sign lord</th><th className={th}>Star lord</th><th className={th}>Sub lord</th><th className={th}>Sub-sub</th></tr></thead>
                <tbody>{c.planets.map((p) => (
                  <tr key={p.name}><td className={td}><P n={p.name} />{p.retro && p.name !== "Rahu" && p.name !== "Ketu" ? " (R)" : ""}</td><td className={td}>{p.degree}</td><td className={td}>{p.sign}</td><td className={td}>{p.nakshatra}</td><td className={td}>{p.house}</td>
                    <td className={td}><P n={p.lords.sign} /></td><td className={td}><P n={p.lords.star} /></td><td className={td}><P n={p.lords.sub} /></td><td className={td}><P n={p.lords.subSub} /></td></tr>))}</tbody>
              </table></div>
            </Card>
          )}

          {tab === "cusps" && (
            <Card title="Cusp table (Placidus)">
              <div className="overflow-x-auto"><table className="w-full min-w-[640px] border-collapse">
                <thead><tr><th className={th}>Cusp</th><th className={th}>Longitude</th><th className={th}>Sign</th><th className={th}>Nakshatra</th><th className={th}>Sign lord</th><th className={th}>Star lord</th><th className={th}>Sub lord</th><th className={th}>Sub-sub</th></tr></thead>
                <tbody>{c.cusps.map((x) => (
                  <tr key={x.house}><td className={`${td} font-bold`}>{x.house}</td><td className={td}>{x.degree}</td><td className={td}>{x.sign}</td><td className={td}>{x.nakshatra}</td>
                    <td className={td}><P n={x.lords.sign} /></td><td className={td}><P n={x.lords.star} /></td><td className={td}><P n={x.lords.sub} /></td><td className={td}><P n={x.lords.subSub} /></td></tr>))}</tbody>
              </table></div>
            </Card>
          )}

          {tab === "sig" && (
            <>
              <Card title="House significators (A–D)">
                <p className="mb-2 text-xs text-ink/60"><b>A</b> planets in star of occupants · <b>B</b> occupants · <b>C</b> planets in star of the owner · <b>D</b> owner (cusp sign lord). A is the strongest.</p>
                <div className="overflow-x-auto"><table className="w-full min-w-[560px] border-collapse">
                  <thead><tr><th className={th}>House</th><th className={th}>A</th><th className={th}>B</th><th className={th}>C</th><th className={th}>D</th></tr></thead>
                  <tbody>{data.significators.map((h) => <tr key={h.house}><td className={`${td} font-bold`}>{h.house}</td><td className={td}><PL list={h.A} /></td><td className={td}><PL list={h.B} /></td><td className={td}><PL list={h.C} /></td><td className={td}><PL list={h.D} /></td></tr>)}</tbody>
                </table></div>
              </Card>
              <Card title="Planet significations">
                <p className="mb-2 text-xs text-ink/60">Levels: <b>1</b> houses occupied by the star lord · <b>2</b> house occupied by the planet · <b>3</b> houses owned by the star lord · <b>4</b> houses owned by the planet.</p>
                <div className="overflow-x-auto"><table className="w-full min-w-[620px] border-collapse">
                  <thead><tr><th className={th}>Planet</th><th className={th}>Level 1</th><th className={th}>Level 2</th><th className={th}>Level 3</th><th className={th}>Level 4</th><th className={th}>All houses</th></tr></thead>
                  <tbody>{data.significations.map((s) => <tr key={s.planet}><td className={td}><P n={s.planet} /></td>{s.levels.map((l, i) => <td key={i} className={td}>{l.join(", ") || <span className="text-ink/40">—</span>}</td>)}<td className={`${td} font-bold`}>{s.all.join(", ") || "—"}</td></tr>)}</tbody>
                </table></div>
              </Card>
            </>
          )}

          {tab === "ruling" && (
            <Card title="Ruling planets" right={
              <div className="flex items-center gap-2">
                <input type="datetime-local" aria-label="Moment for ruling planets" value={rulingAt} onChange={(e) => setRulingAt(e.target.value)} className={`${inputCls} !w-auto`} />
                <button onClick={() => run({ rulingAt })} disabled={busy} className="rounded-lg bg-[#8a2020] px-3 py-2 text-xs font-bold text-white disabled:opacity-60">Update</button>
                <button onClick={() => { const n = nowLocal(); setRulingAt(n); run({ rulingAt: n }); }} className="rounded-lg border border-ink/20 px-3 py-2 text-xs font-bold text-ink/70">Now</button>
              </div>}>
              <p className="mb-3 text-xs text-ink/60">Computed for the chosen moment at the birth place (local time of the selected place). Day starts at sunrise.</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {data.ruling.items.map((i) => <div key={i.role} className="rounded-lg bg-champagne p-3"><div className="text-xs font-bold uppercase text-ink/60">{i.role}</div><div className="text-lg"><P n={i.planet} /></div></div>)}
              </div>
              <div className="mt-3 text-sm"><b>Strongest first:</b> {data.ruling.ranked.map((r, i) => <span key={r.planet}>{i > 0 && " · "}<P n={r.planet} /> ×{r.count}</span>)}</div>
            </Card>
          )}

          {tab === "events" && (
            <Card title="Event prediction">
              <p className="mb-3 text-xs text-ink/60">
                The sub lord of each event&apos;s primary cusp is tested for the verdict. The table below shows all planets&apos; significations — which houses each signifies and whether those are positive/negative/neutral for this event.
                Treat the verdict as an aid, not a conclusion.
              </p>
              {data.events.length === 0 && <Notice>No events are enabled. Add them in <a className="font-bold underline" href="/prescription-pad/astro/admin">Admin</a>.</Notice>}
              <ul className="space-y-2">
                {data.events.map((e) => (
                  <li key={e.id} className="rounded-xl border border-ink/10">
                    <button className="flex w-full flex-wrap items-center gap-2 px-3 py-3 text-left" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                      <span className="font-bold">{e.name}</span>
                      <span className="text-xs text-ink/60">Cusp {e.primaryHouse} sub lord <P n={e.subLord} /></span>
                      <span className={`ml-auto rounded-full px-3 py-1 text-xs font-bold ${verdictCls(e.verdict)}`}>{e.verdict}</span>
                    </button>
                    {open === e.id && (
                      <div className="border-t border-ink/10 px-3 py-3 text-sm space-y-3">
                        {/* Sub lord detail (verdict basis) */}
                        <div>
                          <p className="text-xs font-bold uppercase text-ink/60 mb-1">Sub lord (<P n={e.subLord} />) signified houses</p>
                          <div className="flex flex-wrap gap-1.5">
                            {e.signified.map((s) => <span key={s.house} title={`signified at level ${s.level}`} className={`rounded-md px-2 py-1 text-xs font-bold ${s.kind === "positive" ? "bg-green-100 text-green-800" : s.kind === "negative" ? "bg-red-100 text-red-800" : s.kind === "neutral" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"}`}>H{s.house} · L{s.level}</span>)}
                            {e.signified.length === 0 && <span className="text-ink/50">The sub lord signifies no house.</span>}
                          </div>
                          <p className="mt-1 text-xs text-ink/70">Positive hits: <b>{e.positiveHits.join(", ") || "none"}</b> · Negative hits: <b>{e.negativeHits.join(", ") || "none"}</b> · Neutral: <b>{e.neutralHits.join(", ") || "none"}</b> · Net score <b>{e.score}</b></p>
                        </div>
                        {/* All planets breakdown */}
                        <div>
                          <p className="text-xs font-bold uppercase text-ink/60 mb-2">All planets — signification breakdown</p>
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[520px] border-collapse text-xs">
                              <thead>
                                <tr>
                                  <th className={th}>Planet</th>
                                  <th className={th}>Positive hits</th>
                                  <th className={th}>Negative hits</th>
                                  <th className={th}>Neutral</th>
                                  <th className={th}>Score</th>
                                  <th className={th}>Signified houses</th>
                                </tr>
                              </thead>
                              <tbody>
                                {e.allPlanets.map((row: PlanetEventRow) => (
                                  <tr key={row.planet} className={row.planet === e.subLord ? "bg-champagne font-semibold" : ""}>
                                    <td className={td}><P n={row.planet} />{row.planet === e.subLord ? <span className="ml-1 text-[10px] text-ink/50">(sub lord)</span> : null}</td>
                                    <td className={td}><span className="text-green-700 font-bold">{row.positiveHits.join(", ") || "—"}</span></td>
                                    <td className={td}><span className="text-red-700 font-bold">{row.negativeHits.join(", ") || "—"}</span></td>
                                    <td className={td}>{row.neutralHits.join(", ") || "—"}</td>
                                    <td className={td}><span className={row.score > 0 ? "text-green-700 font-bold" : row.score < 0 ? "text-red-700 font-bold" : "text-ink/50"}>{row.score > 0 ? `+${row.score}` : row.score}</span></td>
                                    <td className={td}>
                                      <div className="flex flex-wrap gap-1">
                                        {row.signified.map((s) => (
                                          <span key={s.house} title={`level ${s.level}`} className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${s.kind === "positive" ? "bg-green-100 text-green-800" : s.kind === "negative" ? "bg-red-100 text-red-800" : s.kind === "neutral" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"}`}>H{s.house}·L{s.level}</span>
                                        ))}
                                        {row.signified.length === 0 && <span className="text-ink/40">—</span>}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                        {e.notes && <p className="text-xs text-ink/60">{e.notes}</p>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
