"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CITIES } from "@/lib/calculators";
import { PLANETS, MISC_REMEDY_CATEGORY, DEFAULT_PAD_SECTIONS, DEFAULT_PAD_LABELS, resolveLabel, type PadSection, type PadLabel, type Anushthan, type GemGrade, type CaratOption } from "@/lib/cms";
import { generatePrescriptionPdf, preloadPdfAssets, downloadPdf, type PrescriptionPdfData } from "@/lib/prescriptionPad/generatePdf";
import { toHindi } from "@/lib/prescriptionPad/hindi";
import { computeFullDasha, RASHIS, type MahaDasha } from "@/lib/vedic";
import { KundaliMilan } from "./KundaliMilan";
import { BirthChildKundali } from "./BirthChildKundali";
import { VargaCharts, PDF_ALWAYS } from "./VargaCharts";
import type { VargaCode } from "@/lib/varga";
import { buildVargaChart } from "@/lib/vargaChart";
import { vargaLongitude } from "@/lib/varga";
import { SidebarContent, MobileMenu } from "./PadNav";
import { AspectChart, AspectChips, AspectSummary, AspectTable, enName, type AspectChartData, type AspectPlanet } from "./AspectChart";

/* ---------------- types ---------------- */
type Rem = { id: string; planet: string; title: string; enabled?: boolean };
type MiscRem = { id: string; title: string; enabled?: boolean };
type CountOpt = { id: string; title: string };
type GemRate = { id: string; label: string; price: number };
type Gem = { planet: string; stone: string; weight: string; metal: string; finger: string; day: string; rudraksha: string; carat?: string; grade?: string; rateA?: number; rateB?: number; rateC?: number; rates?: GemRate[]; rateLabel?: string; price?: number };
type AnuRow = { title: string; purpose: string; dakshina: string };
type Row = { planet: string; remedies: string[]; notes: string; remedyCounts?: Record<string, string> };
type KPlanet = { name: string; color?: string; retro?: boolean; abbr: string; lon: number; rashi: number; house: number; sign: string; nakshatra: string; nakshatra_lord?: string };
type Dasha = { mahadasha: string; antardasha: string };
type Consultation = {
  id: string; patientName: string; mobile: string; gender: string; dob: string; tob: string; place: string;
  astrologer: string; mahadasha: string; antardasha: string; pratyantar: string; dosha: string; yog: string;
  kundali: unknown; rows: Row[]; gemstones: Gem[]; anushthan?: AnuRow[]; notes: string; createdAt: string;
};

const emptyRow = (): Row => ({ planet: "", remedies: [], notes: "" });
const blankGem = (planet = ""): Gem => ({ planet, stone: "", weight: "", metal: "", finger: "", day: "", rudraksha: "", carat: "", grade: "" });

/** sidereal longitude -> "12°34'" */
function fmtDeg(lon: number): string {
  const d = ((lon % 30) + 30) % 30;
  const deg = Math.floor(d);
  const min = Math.floor((d - deg) * 60);
  return `${deg}°${String(min).padStart(2, "0")}'`;
}
/** YYYY-MM-DD -> DD/MM/YYYY */
const fmtDMY = (ymd: string) => {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-");
  return d && m && y ? `${d}/${m}/${y}` : ymd;
};
/** Local (not UTC) YYYY-MM-DD — toISOString() would show yesterday before 5:30 AM IST. */
function ymdLocal(d: Date): string { const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }
/** As the user types digits, auto-insert "/" -> "DD/MM/YYYY" (max 8 digits). */
function maskDMY(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += "/" + digits.slice(2, 4);
  if (digits.length > 4) out += "/" + digits.slice(4, 8);
  return out;
}
/** "DD/MM/YYYY" -> "YYYY-MM-DD", or "" if incomplete/not a real calendar date. */
function parseDMY(str: string): string {
  const m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return "";
  const [, d, mo, y] = m;
  const day = Number(d), month = Number(mo), year = Number(y);
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return "";
  return `${y}-${mo}-${d}`;
}

/* ---------------- letterhead + footer (page banners + print) ----------------
   Every line is admin-editable via the padLabels collection (resolver `L`). */
type LabelFn = (key: string, fallback: string) => string;

/* ---------------- main ---------------- */
/** Optional deep-link values (from the dashboard) that pre-fill the pad on first load. */
export type PadInitial = { view?: "milan" | "birth"; name?: string; gender?: string; dob?: string; tob?: string; place?: string; records?: boolean; open?: string };

export function PrescriptionPad({ initial }: { initial?: PadInitial } = {}) {
  const [view, setView] = useState<"rx" | "milan" | "birth">(initial?.view ?? "rx");
  const [remedies, setRemedies] = useState<Rem[]>([]);
  const [miscRemedies, setMiscRemedies] = useState<MiscRem[]>([]);
  const [countOptions, setCountOptions] = useState<CountOpt[]>([]);
  const [gemDefaults, setGemDefaults] = useState<(Gem & { kind?: string; rateA?: number; rateB?: number; rateC?: number; rates?: GemRate[] })[]>([]);
  const [padSections, setPadSections] = useState<PadSection[]>(DEFAULT_PAD_SECTIONS);
  const [anushthanCatalog, setAnushthanCatalog] = useState<Anushthan[]>([]);
  const [gemGrades, setGemGrades] = useState<GemGrade[]>([]);
  const [carats, setCarats] = useState<CaratOption[]>([]);
  const [anushthanRows, setAnushthanRows] = useState<AnuRow[]>([]);
  const [anuQuery, setAnuQuery] = useState("");
  const [remedyCats, setRemedyCats] = useState<{ key: string; title: string; enabled?: boolean }[]>([]);
  const [padLabels, setPadLabels] = useState<PadLabel[]>(DEFAULT_PAD_LABELS);
  const L = useCallback((key: string, fallback: string) => resolveLabel(padLabels, key, fallback), [padLabels]);

  const [patientName, setPatientName] = useState(initial?.name ?? "");
  const [mobile, setMobile] = useState("");
  const [gender, setGender] = useState(initial?.gender ?? "");
  const [dob, setDob] = useState(initial?.dob ?? "");
  const [dobText, setDobText] = useState(initial?.dob ? fmtDMY(initial.dob) : ""); // what's shown in the DD/MM/YYYY input
  const [tob, setTob] = useState(initial?.tob ?? "");
  const [place, setPlace] = useState(initial?.place ?? "Lucknow");

  const [mahadasha, setMahadasha] = useState("");
  const [antardasha, setAntardasha] = useState("");
  const [pratyantar, setPratyantar] = useState("");
  const [dosha, setDosha] = useState("");
  const [yog, setYog] = useState("");

  const [placeCoords, setPlaceCoords] = useState<{ lat: number; lon: number; tzone: number } | null>(null);
  const [chart, setChart] = useState<string | null>(null);
  const [gochar, setGochar] = useState<string | null>(null);
  const [gocharPlanets, setGocharPlanets] = useState<{ name: string; rashi: string; house: number; degree: string; lon?: number; nakshatra: string; retrograde: boolean; color: string }[] | null>(null);
  const [kundali, setKundali] = useState<unknown>(null);
  const [kundaliState, setKundaliState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [zoom, setZoom] = useState(false);
  const [gocharZoom, setGocharZoom] = useState(false);
  const [pdfVargas, setPdfVargas] = useState<VargaCode[]>(PDF_ALWAYS);
  const [fullDasha, setFullDasha] = useState<MahaDasha[] | null>(null);
  const [expandedMaha, setExpandedMaha] = useState<Record<string, boolean>>({});
  const [expandedAntar, setExpandedAntar] = useState<Record<string, boolean>>({});

  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [gems, setGems] = useState<Gem[]>([blankGem()]);
  const [notes, setNotes] = useState("");

  const [now] = useState(() => new Date());
  const astrologer = "आचार्य भालचन्द्र डी पाठक";
  /** Fields the astrologer has typed into (or that came from a loaded record) —
   *  auto-fill must NEVER overwrite these, so manual corrections stick + save. */
  const manualDasha = useRef<Record<string, boolean>>({});
  // Varshphal (solar-return) chart: age is prefilled with the current age, astrologer can change it
  type VarshphalData = { year: number; age: number; date: string; kundali: { asc_rashi: number; planets: KPlanet[] } };
  const [vp, setVp] = useState<VarshphalData | null>(null);
  const [vpAge, setVpAge] = useState("");
  const [vpCur, setVpCur] = useState("");
  const vpManual = useRef(false);
  const vpAgeRef = useRef("");
  vpAgeRef.current = vpAge;
  const markDasha = (key: string) => { manualDasha.current[key] = true; };

  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  const [today, setToday] = useState<Consultation[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [results, setResults] = useState<Consultation[] | null>(null);
  const [recDate, setRecDate] = useState("");
  const [dateRecs, setDateRecs] = useState<Consultation[] | null>(null);

  const [sideOpen, setSideOpen] = useState(!!initial?.records); // mobile: search / records drawer
  const [navOpen, setNavOpen] = useState(false); // mobile: left menu
  // Share the patient's birth details with the Chart / Yog / Dasha / Dosha / Ashtakvarg pages
  useEffect(() => {
    if (!dob || !tob || !place) return;
    try { localStorage.setItem("tathastu_astro_birth_v1", JSON.stringify({ dob, tob, place, custom: false, lat: "", lon: "", tzone: "5.5" })); } catch { /* storage unavailable */ }
  }, [dob, tob, place]);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  useEffect(() => setPortal(document.getElementById("print-portal")), []);
  useEffect(() => { preloadPdfAssets(); }, []); // warm font + letterhead so PDF is instant

  const fetchToday = useCallback(() => {
    fetch("/api/prescriptions?today=1").then((r) => r.json()).then((j) => setToday(j.consultations || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/content/planetRemedies").then((r) => r.json()).then((d) => Array.isArray(d) && setRemedies(d)).catch(() => {});
    fetch("/api/content/remedyCategories").then((r) => r.json()).then((d) => Array.isArray(d) && setRemedyCats(d)).catch(() => {});
    fetch("/api/content/miscRemedies").then((r) => r.json()).then((d) => Array.isArray(d) && setMiscRemedies(d)).catch(() => {});
    fetch("/api/content/remedyCounts").then((r) => r.json()).then((d) => Array.isArray(d) && setCountOptions(d)).catch(() => {});
    fetch("/api/content/gemstones").then((r) => r.json()).then((d) => Array.isArray(d) && setGemDefaults(d)).catch(() => {});
    fetch("/api/content/padSections").then((r) => r.json()).then((d) => Array.isArray(d) && d.length && setPadSections(d)).catch(() => {});
    fetch("/api/content/padLabels").then((r) => r.json()).then((d) => Array.isArray(d) && d.length && setPadLabels(d)).catch(() => {});
    fetch("/api/content/anushthan").then((r) => r.json()).then((d) => Array.isArray(d) && setAnushthanCatalog(d)).catch(() => {});
    fetch("/api/content/gemGrades").then((r) => r.json()).then((d) => Array.isArray(d) && setGemGrades(d)).catch(() => {});
    fetch("/api/content/carats").then((r) => r.json()).then((d) => Array.isArray(d) && setCarats(d)).catch(() => {});
    fetchToday();
  }, [fetchToday]);

  // dashboard → "Recent Prescriptions": open that saved record once
  useEffect(() => {
    const id = initial?.open;
    if (!id) return;
    fetch(`/api/prescriptions?id=${encodeURIComponent(id)}`).then((r) => r.json()).then((j) => { if (j.consultation) load(j.consultation); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // new birth details → go back to the current-age Varshphal
  useEffect(() => { vpManual.current = false; }, [dob, tob, place]);

  // Varshphal age changed by the astrologer → recompute only the Varshphal chart
  useEffect(() => {
    if (!vpManual.current || !dob || !tob || !place.trim()) return;
    const a = Math.round(Number(vpAge));
    if (!Number.isFinite(a) || a < 1 || a > 120) return;
    const city = CITIES.find((x) => x.name.toLowerCase() === place.toLowerCase());
    const coords = placeCoords || (city ? { lat: city.lat, lon: city.lon, tzone: city.tzone } : null);
    const t = setTimeout(() => {
      fetch("/api/kundli", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dob, tob, place, lat: coords?.lat, lon: coords?.lon, tzone: coords?.tzone, vpAge: a }) })
        .then((r) => r.json())
        .then((j) => { if (j.ok && j.varshphal) setVp(j.varshphal); })
        .catch(() => {});
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vpAge]);

  // auto-generate Kundali + auto-fill dasha once birth date + time are present
  useEffect(() => {
    if (!dob || !tob) return;
    // जन्म स्थान खाली कर दिया गया — पुरानी/गलत कुंडली दिखाने के बजाय साफ कर दें और रुक जाएं।
    if (!place.trim()) {
      setChart(null); setGochar(null); setKundali(null); setKundaliState("idle");
      return;
    }
    const city = CITIES.find((x) => x.name.toLowerCase() === place.toLowerCase());
    const coords = placeCoords || (city ? { lat: city.lat, lon: city.lon, tzone: city.tzone } : null);
    setKundaliState("loading");
    const t = setTimeout(() => {
      fetch("/api/kundli", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dob, tob, place, lat: coords?.lat, lon: coords?.lon, tzone: coords?.tzone, vpAge: vpManual.current ? Number(vpAgeRef.current) : undefined }) })
        .then((r) => r.json())
        .then((j) => {
          if (j.ok) {
            setVp(j.varshphal || null);
            if (j.varshphal && !vpManual.current) { setVpAge(String(j.varshphal.age)); setVpCur(String(j.varshphal.age)); }
            setChart(j.chart); setGochar(j.gochar || null); setGocharPlanets(j.gocharPlanets || null); setKundali(j.kundali); setKundaliState("done");
            // reset chart selector to D1
            // Compute full Vimshottari dasha tree (client-side, no extra API call)
            const kk2 = j.kundali as { planets?: { name: string; lon: number }[] };
            const moonPlanet = kk2?.planets?.find((p: { name: string; lon: number }) => p.name === "चंद्र");
            const moonLon = moonPlanet?.lon ?? -1;
            if (moonLon >= 0) {
              const [yy, mm2, dd] = dob.split("-").map(Number);
              const [hh2, mn2] = tob.split(":").map(Number);
              const birthDate = new Date(Date.UTC(yy, mm2 - 1, dd, hh2 || 0, mn2 || 0) - 5.5 * 3600000);
              const fd = computeFullDasha(moonLon, birthDate);
              setFullDasha(fd);
              setExpandedMaha({}); setExpandedAntar({});
              // Auto-fill pratyantar from the computed dasha tree
              const m2 = manualDasha.current;
              if (!m2.pratyantar) {
                const nowMs = Date.now();
                const currMaha = fd.find((x) => x.status === "current");
                const currAntar = currMaha?.antars.find((x) => nowMs >= x.start.getTime() && nowMs < x.end.getTime());
                const currPrat = currAntar?.pratyantars.find((x) => nowMs >= x.start.getTime() && nowMs < x.end.getTime());
                if (currPrat) {
                  const fmtD = (d: Date) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
                  setPratyantar(`${currPrat.lord} (till ${fmtD(currPrat.end)})`);
                }
              }
            }
            const kk = j.kundali as { dasha?: Dasha; doshaStr?: string; yogStr?: string };
            // Only auto-fill fields the astrologer hasn't edited/loaded — never
            // clobber a manual correction (e.g. a hand-typed Yog/Dosh).
            const m = manualDasha.current;
            if (kk?.dasha) {
              if (!m.mahadasha) setMahadasha(kk.dasha.mahadasha);
              if (!m.antardasha) setAntardasha(kk.dasha.antardasha);
            }
            if (kk?.doshaStr && !m.dosha) setDosha(kk.doshaStr);
            if (kk?.yogStr && !m.yog) setYog(kk.yogStr);
          } else setKundaliState("error");
        })
        .catch(() => setKundaliState("error"));
    }, 350);
    return () => clearTimeout(t);
  }, [dob, tob, place, placeCoords]);

  /** Birth date field: mask keystrokes as DD/MM/YYYY, commit to ISO `dob` only once complete & valid. */
  const onDobChange = (raw: string) => {
    const masked = maskDMY(raw);
    setDobText(masked);
    const iso = parseDMY(masked);
    setDob(iso); // "" while incomplete/invalid — avoids firing kundli generation on a half-typed date
  };

  const remediesFor = useCallback(
    (planet: string): Rem[] =>
      planet === MISC_REMEDY_CATEGORY
        ? miscRemedies.filter((r) => r.enabled !== false).map((r) => ({ id: r.id, planet: MISC_REMEDY_CATEGORY, title: r.title }))
        : remedies.filter((r) => r.planet === planet && r.enabled !== false),
    [remedies, miscRemedies]
  );
  const kPlanets = useMemo<KPlanet[]>(() => ((kundali as { planets?: KPlanet[] } | null)?.planets ?? []), [kundali]);

  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const toggleRemedy = (i: number, remedy: string) =>
    setRows((rs) => rs.map((r, idx) => {
      if (idx !== i) return r;
      const checked = r.remedies.includes(remedy);
      const remedies = checked ? r.remedies.filter((x) => x !== remedy) : [...r.remedies, remedy];
      const remedyCounts = { ...(r.remedyCounts || {}) };
      if (checked) delete remedyCounts[remedy]; // clear its count when unchecked
      return { ...r, remedies, remedyCounts };
    }));
  /** Set (or clear, when count === "") the admin-defined count/frequency picked for one remedy on a row. */
  const setRemedyCount = (i: number, remedy: string, count: string) =>
    setRows((rs) => rs.map((r, idx) => {
      if (idx !== i) return r;
      const remedyCounts = { ...(r.remedyCounts || {}) };
      if (count) remedyCounts[remedy] = count; else delete remedyCounts[remedy];
      return { ...r, remedyCounts };
    }));
  /** Remedy text with its selected count appended, e.g. "रामरक्षा पाठ (11)". */
  const remedyLine = (row: Row, title: string) => {
    const c = row.remedyCounts?.[title];
    return c ? `${title} (${c})` : title;
  };

  /** Auto price = ratti × per-ratti rate. Ratti comes from the कैरेट/रत्ती field
   *  (else parsed from the weight). Grade picks rateA/B/C; defaults to Grade A so
   *  a plain "5 ratti" with a ₹400/ratti rate = ₹2000 without choosing a grade.
   *  Used only to compute a FRESH price while the astrologer is actively picking/
   *  editing a row — once picked, the number is snapshotted onto `price` (see
   *  setGemAt/loadGemInto below) so later admin rate edits never change it. */
  const calcGemPriceNumber = useCallback((g: Gem): number => {
    const ratti = parseFloat(String(g.carat || g.weight || "").replace(/[^\d.]/g, ""));
    if (!ratti) return 0;
    // rate comes from the row, else falls back to the admin gemstone for this planet
    // (so setting the ₹/ratti in admin shows a price even on already-added rows)
    const src = gemDefaults.find((x) => x.planet === g.planet);
    const rateA = g.rateA ?? src?.rateA;
    const rateB = g.rateB ?? src?.rateB;
    const rateC = g.rateC ?? src?.rateC;
    const gi = g.grade ? gemGrades.findIndex((x) => x.title === g.grade) : 0;
    const rate = gi === 1 ? rateB : gi === 2 ? rateC : rateA; // default = Grade A
    if (!rate || rate <= 0) return 0;
    return Math.round(ratti * rate);
  }, [gemGrades, gemDefaults]);

  /** Display/print price. Prefers the SAVED snapshot (`g.price`) — the exact
   *  number chosen at pick-time — so Screen, Print, PDF, Save and Share always
   *  show the identical figure, unaffected by later Admin price changes. Falls
   *  back to a live calc only for a row that hasn't been snapshotted yet. */
  const gemPrice = useCallback((g: Gem): string => {
    const n = typeof g.price === "number" && g.price > 0 ? g.price : calcGemPriceNumber(g);
    return n > 0 ? `₹${n.toLocaleString("en-IN")}` : "";
  }, [calcGemPriceNumber]);

  // D9 chart is no longer rendered as an image — planets are shown in a table instead.

  const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  const setGemAt = (i: number, patch: Partial<Gem>) =>
    setGems((gs) => gs.map((g, idx) => {
      if (idx !== i) return g;
      const next = { ...g, ...patch };
      const price = calcGemPriceNumber(next);
      return { ...next, price: price > 0 ? price : undefined };
    }));
  const loadGemInto = (i: number, planet: string) => {
    const d = gemDefaults.find((x) => x.planet === planet);
    setGems((gs) => gs.map((g, idx) => {
      if (idx !== i) return g;
      const next: Gem = d
        ? { planet, stone: d.stone, weight: d.weight, metal: d.metal, finger: d.finger, day: d.day, rudraksha: "", carat: g.carat || "", grade: g.grade || "", rateA: d.rateA, rateB: d.rateB, rateC: d.rateC, rates: d.rates || [] }
        : { ...blankGem(planet), carat: g.carat || "", grade: g.grade || "" };
      const price = calcGemPriceNumber(next);
      return { ...next, price: price > 0 ? price : undefined };
    }));
  };

  /** Astrologer picks one admin-defined rate option (e.g. "5 Ratti — ₹10,000") for the
   *  currently-selected planet. Its exact label+price snapshot onto the row so later
   *  admin edits never change an already-picked prescription. Blank selection falls
   *  back to the old carat×rate calc. */
  const selectGemRate = (i: number, rateId: string) =>
    setGems((gs) => gs.map((g, idx) => {
      if (idx !== i) return g;
      const src = gemDefaults.find((x) => x.planet === g.planet);
      const r = src?.rates?.find((x) => x.id === rateId);
      if (!r) return { ...g, rateLabel: undefined, price: calcGemPriceNumber(g) || undefined };
      return { ...g, rateLabel: r.label, price: r.price };
    }));

  /** Admin enters English; the pad/PDF/record store the Hindi form (manual
   *  `titleHi` override wins, else auto-converted). */
  const anuHi = useCallback((a: Anushthan): AnuRow => ({
    title: toHindi(a.title, a.titleHi),
    purpose: toHindi(a.purpose),
    dakshina: a.dakshina,
  }), []);

  /** Toggle an Anushthan catalog row on/off for this prescription (matched by its Hindi name). */
  const toggleAnushthan = (a: Anushthan) => {
    const hi = anuHi(a);
    setAnushthanRows((rows) =>
      rows.some((r) => r.title === hi.title)
        ? rows.filter((r) => r.title !== hi.title)
        : [...rows, hi]);
  };

  const resetAll = () => {
    setPatientName(""); setMobile(""); setGender(""); setDob(""); setDobText(""); setTob(""); setPlace("Lucknow"); setPlaceCoords(null);
    setMahadasha(""); setAntardasha(""); setPratyantar(""); setDosha(""); setYog("");
    manualDasha.current = {}; // new patient → auto-fill is free to populate again
    setChart(null); setGochar(null); setGocharPlanets(null); setKundali(null); setKundaliState("idle");
    setRows([emptyRow()]); setGems([blankGem()]); setAnushthanRows([]); setAnuQuery(""); setNotes(""); setSavedId(null);
  };

  const load = (c: Consultation) => {
    setPatientName(c.patientName); setMobile(c.mobile); setGender(c.gender); setDob(c.dob); setDobText(fmtDMY(c.dob)); setTob(c.tob); setPlace(c.place || "Lucknow");
    setMahadasha(c.mahadasha); setAntardasha(c.antardasha); setPratyantar(c.pratyantar); setDosha(c.dosha); setYog(c.yog);
    // saved values are authoritative — lock them so the kundli refetch (triggered
    // by setDob/setTob/setPlace above) can't overwrite what was saved.
    manualDasha.current = { mahadasha: true, antardasha: true, pratyantar: true, dosha: true, yog: true };
    setKundali(c.kundali); setRows(c.rows?.length ? c.rows : [emptyRow()]); setGems(c.gemstones?.length ? c.gemstones : [blankGem()]); setAnushthanRows(Array.isArray(c.anushthan) ? c.anushthan : []); setNotes(c.notes);
    setSavedId(c.id); setSideOpen(false); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); setChart(null); setGochar(null); setGocharPlanets(null); setKundaliState("idle"); setResults(null); setFullDasha(null);
  };

  const doSave = async (): Promise<string | null> => {
    if (!patientName.trim()) { alert("ग्राहक का नाम ज़रूरी है।"); return null; }
    setSaving(true);
    try {
      const body = JSON.stringify({ patientName, mobile, gender, dob, tob, place, astrologer, mahadasha, antardasha, pratyantar, dosha, yog, kundali, rows, gemstones: gems.filter((g) => g.stone), anushthan: anushthanRows, notes });
      // once a record already has an id, update it in place — every later Save/Share
      // click on the same visit should NOT create a new duplicate entry
      const url = savedId ? `/api/prescriptions?id=${encodeURIComponent(savedId)}` : "/api/prescriptions";
      const r = await fetch(url, { method: savedId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && j.id) { setSavedId(j.id); fetchToday(); return j.id as string; }
      const message = j.error || (r.status === 401 ? "Login session expire ho gaya. Dobara login karein." : `Save failed (HTTP ${r.status})`);
      alert(j.detail ? `${message}\n\nDetails: ${j.detail}` : message);
      return null;
    } catch (err) {
      alert(`सेव नहीं हुआ — ${err instanceof Error ? err.message : "Network error"}`);
      return null;
    }
    finally { setSaving(false); }
  };
  const save = () => { doSave(); };

  // Coordinate-accurate PDF (matches the physical pad). One click = one PDF.
  const [pdfBusy, setPdfBusy] = useState<"digital" | "print" | null>(null);

  /** Extra data for the full report PDF: planet table, D1/D9 (+ ticked vargas) charts, Vimshottari table. */
  const buildReportExtras = (): Partial<PrescriptionPdfData> => {
    const k = kundali as { ascendant?: string; ascendant_lon?: number; asc_rashi?: number; sign?: string; nakshatra?: string; charan?: number; planets?: (KPlanet & { name: string })[] } | null;
    if (!k || !Array.isArray(k.planets) || k.planets.length === 0) return {};
    const span = 360 / 27, padaSpan = 360 / 108;
    const dm = (n: number) => `${Math.floor(n)}° ${String(Math.floor((n - Math.floor(n)) * 60)).padStart(2, "0")}'`;
    const within = (lon: number) => ((lon % 30) + 30) % 30;
    const pada = (lon: number) => Math.floor(((((lon % 360) + 360) % 360) % span) / padaSpan) + 1;
    const ascLon = k.ascendant_lon ?? 0;
    const planetTable = [
      { name: "लग्न", sign: k.ascendant || "", degree: dm(within(ascLon)), nakshatra: "", house: 1 },
      ...k.planets.map((p) => ({ name: p.name, sign: p.sign, degree: dm(within(p.lon)), nakshatra: `${p.nakshatra} (${pada(p.lon)})`, house: p.house })),
    ];
    const kin = { ascendant_lon: ascLon, planets: k.planets.map((p) => ({ name: p.name, abbr: p.abbr, color: p.color, lon: p.lon })) };
    const retroSet = new Set(k.planets.filter((p) => p.retro).map((p) => p.name));
    const mkVarga = (code: VargaCode) => {
      const v = buildVargaChart(kin, code);
      return {
        title: `${v.title}`,
        ascSign: v.ascSign,
        planets: v.planets.map((p) => ({ name: p.name, abbr: p.abbr, house: p.house, degree: Math.floor(Number.parseInt(p.degree, 10) || 0), retro: code === "D1" && retroSet.has(p.name) })),
      };
    };
    // PDF order: D1, D9 (row 1) → Moon chart, Varshphal chart (row 2) → any extra vargas the astrologer ticked.
    const charts = PDF_ALWAYS.map(mkVarga);

    // Chandra/Moon chart: keep the same natal planetary longitudes, but use
    // the Moon's sign as the first house. This is a genuine Chandra Lagna chart,
    // not a duplicate of D1 with its title changed.
    const moon = k.planets.find((p) => p.name === "चंद्र" || p.name === "Moon");
    if (moon) {
      const moonSign = Math.floor((((moon.lon % 360) + 360) % 360) / 30);
      charts.push({
        title: "चन्द्र कुण्डली (Moon Chart)",
        ascSign: moonSign,
        planets: k.planets.map((p) => ({
          name: p.name, abbr: p.abbr,
          house: (Math.floor((((p.lon % 360) + 360) % 360) / 30) - moonSign + 12) % 12 + 1,
          degree: Math.floor(((p.lon % 30) + 30) % 30),
          retro: retroSet.has(p.name),
        })),
      });
    }

    // Varshphal (solar-return) chart: computed by /api/kundli for the current Varshphal year.
        if (vp?.kundali?.planets?.length) {
      charts.push({
        title: `वर्षफल कुण्डली (${vp.year}, आयु ${vp.age})`,
        ascSign: vp.kundali.asc_rashi,
        planets: vp.kundali.planets.map((p) => ({
          name: p.name, abbr: p.abbr, house: p.house,
          degree: Math.floor(((p.lon % 30) + 30) % 30),
          retro: !!p.retro,
        })),
      });
    }
    // extra ticked vargas (D1 / D9 already included above)
    pdfVargas.filter((c) => !PDF_ALWAYS.includes(c)).forEach((c) => charts.push(mkVarga(c)));
    const f2 = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    const dashaTable = (fullDasha ?? []).map((md) => ({
      lord: md.lord, from: f2(md.start), to: f2(md.end), years: Math.round((md.end.getTime() - md.start.getTime()) / (365.25 * 86400000)), current: md.status === "current",
    }));
    return { lagna: k.ascendant, moonSign: k.sign, nakshatra: k.nakshatra ? `${k.nakshatra}${k.charan ? ` (पाद ${k.charan})` : ""}` : undefined, planetTable, charts, dashaTable };
  };

  const buildPdfData = useCallback((): PrescriptionPdfData => {
    return {
      patientName, mobile, gender,
      dob: fmtDMY(dob), tob, place,
      date: fmtDMY(ymdLocal(now)), astrologer,
      mahadasha, antardasha, pratyantar, dosha, yog,
      ...buildReportExtras(),
      planets: kPlanets.map((p) => ({ name: p.name, abbr: p.abbr, house: p.house, degree: Math.floor(((p.lon % 30) + 30) % 30), retro: !!p.retro })),
      // SAME asc_rashi as the on-screen chart (kundali is the single source of
      // truth) — the PDF's house-number labels must never be recalculated separately.
      ascRashi: (kundali as { asc_rashi?: number } | null)?.asc_rashi ?? 0,
      remedyRows: rows.filter((r) => r.planet).map((r) => ({ planet: r.planet, remedyLines: r.remedies.map((x) => remedyLine(r, x)), notes: r.notes })),
      gemRows: gems.filter((g) => g.stone).map((g) => ({ ...g, price: gemPrice(g) })),
      sections: padSections,
      anushthanRows,
      labels: {
        plabel_name: L("plabel_name", "नाम"),
        plabel_yajman: L("plabel_yajman", "यजमान"),
        plabel_mobile: L("plabel_mobile", "मोबाइल"),
        plabel_gender: L("plabel_gender", "लिंग"),
        plabel_birth: L("plabel_birth", "जन्म"),
        plabel_place: L("plabel_place", "स्थान"),
        plabel_date: L("plabel_date", "दिनांक"),
        label_mahadasha: L("label_mahadasha", "महादशा"),
        label_antardasha: L("label_antardasha", "अन्तर्दशा"),
        label_pratyantar: L("label_pratyantar", "प्र० दशा"),
        label_dosha: L("label_dosha", "दोष"),
        label_yog: L("label_yog", "योग"),
        heading_kundali: L("heading_kundali", "लग्न कुण्डली"),
        heading_remedies: L("heading_remedies", "ग्रह उपाय"),
        heading_gemstones: L("heading_gemstones", "रत्न"),
      },
      notes,
    };
  }, [patientName, mobile, gender, dob, tob, place, now, astrologer, mahadasha, antardasha, pratyantar, dosha, yog, kPlanets, kundali, rows, gems, gemPrice, padSections, anushthanRows, L, notes, pdfVargas, fullDasha]);

  /** तथास्तु ज्योतिषालय — ज्योतिष परामर्श - {PatientName}.pdf */
  const pdfFileName = useCallback(() => {
    const name = (patientName || "ग्राहक").trim().replace(/[\\/:*?"<>|]/g, "");
    return `Acharya Bhalchandra D Pathak - ${name}.pdf`;
  }, [patientName]);

  const downloadDigitalPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy("digital");
    try {
      const blob = await generatePrescriptionPdf(buildPdfData(), "digital");
      downloadPdf(blob, pdfFileName());
    } catch (err) {
      alert(`PDF नहीं बन सकी: ${err instanceof Error ? err.message : String(err)}`);
    } finally { setPdfBusy(null); }
  };

  const openPrintPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy("print");
    const tab = window.open("", "_blank"); // opened in the click so it's not popup-blocked
    try {
      const blob = await generatePrescriptionPdf(buildPdfData(), "print");
      const url = URL.createObjectURL(blob);
      if (tab) tab.location.href = url; else window.open(url, "_blank");
    } catch (err) {
      tab?.close();
      alert(`प्रिंट PDF नहीं बन सकी: ${err instanceof Error ? err.message : String(err)}`);
    } finally { setPdfBusy(null); }
  };

  const search = async (q: string = searchQ) => {
    if (!q.trim()) { setResults(null); return; }
    const r = await fetch(`/api/prescriptions?q=${encodeURIComponent(q)}`);
    const j = await r.json();
    setResults(Array.isArray(j.consultations) ? j.consultations : []);
  };
  const loadByDate = async (date: string) => {
    setRecDate(date);
    if (!date) { setDateRecs(null); return; }
    const r = await fetch(`/api/prescriptions?date=${date}`);
    const j = await r.json();
    setDateRecs(Array.isArray(j.consultations) ? j.consultations : []);
  };
  const deleteRec = async (id: string) => {
    if (!confirm("यह रिकॉर्ड हटा दें?")) return;
    await fetch(`/api/prescriptions?id=${id}`, { method: "DELETE" });
    setDateRecs((rs) => (rs ? rs.filter((c) => c.id !== id) : rs));
    fetchToday();
  };

  /* ---- share ---- */
  const shareText = useCallback((link?: string) => {
    const L: string[] = ["🙏 *आचार्य भालचन्द्र डी पाठक*"];
    if (patientName) L.push(`ग्राहक: ${patientName}`);
    if (dob) L.push(`जन्म: ${fmtDMY(dob)}  ${tob}  ${place}`);
    if (mahadasha) L.push(`महादशा: ${mahadasha}`);
    if (antardasha) L.push(`अन्तर्दशा: ${antardasha}`);
    const rem = rows.filter((r) => r.planet && r.remedies.length).map((r) => `${r.planet}: ${r.remedies.map((x) => remedyLine(r, x)).join(", ")}`);
    if (rem.length) { L.push("*उपाय:*"); rem.forEach((x) => L.push("• " + x)); }
    const gem = gems.filter((g) => g.stone).map((g) => `${g.planet} → ${g.stone} (${g.weight}, ${g.finger})${gemPrice(g) ? ` — ${gemPrice(g)}` : ""}`);
    if (gem.length) { L.push("*रत्न:*"); gem.forEach((x) => L.push("• " + x)); }
    if (notes) L.push(`टिप्पणी: ${notes}`);
    if (link) L.push(`\n📄 पूरी रिपोर्ट देखें/डाउनलोड करें:\n${link}`);
    L.push("\n— आचार्य भालचन्द्र डी पाठक");
    return L.join("\n");
  }, [patientName, dob, tob, place, mahadasha, antardasha, rows, gems, gemPrice, notes]);

  const shareWhatsApp = async () => {
    // save and PDF-build run TOGETHER (was one after the other)
    const pdfP = generatePrescriptionPdf(buildPdfData(), "digital").then((b) => ({ b }), (e) => ({ e }));
    const savedFor = savedId || (await doSave());
    const built = await pdfP;
    if (!savedFor) return;
    const digits = mobile.replace(/\D/g, "");
    const to = digits.length === 10 ? "91" + digits : digits;
    if ("e" in built) { alert(`PDF नहीं बन सकी: ${built.e instanceof Error ? built.e.message : String(built.e)}`); return; }
    const blob = built.b;
    const fname = pdfFileName();
    const file = new File([blob], fname, { type: "application/pdf" });
    // Mobile: share ONLY the PDF (no text) via the native share sheet.
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
    }
    // Desktop / WhatsApp Web can't auto-attach files — download the PDF + open the chat.
    downloadPdf(blob, fname);
    window.open(`https://wa.me/${to}`, "_blank");
    alert("Desktop par WhatsApp me file auto-attach nahi hoti. PDF download ho gayi — chat me attach kar dein.\n(Mobile par sirf PDF direct share hoti hai.)");
  };
  const shareEmail = async () => {
    const savedFor = savedId || (await doSave());
    if (!savedFor) return;
    const link = `${window.location.origin}/rx/${savedFor}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(`ज्योतिष परामर्श — ${patientName || "ग्राहक"}`)}&body=${encodeURIComponent(shareText(link))}`;
  };

  /** Geocode a place name using Nominatim (free, no key needed), fallback for cities not in CITIES list */
  const geocodePlace = async (placeName: string) => {
    const city = CITIES.find((x) => x.name.toLowerCase() === placeName.toLowerCase());
    if (city) { setPlaceCoords({ lat: city.lat, lon: city.lon, tzone: 5.5 }); return; }
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(placeName + " India")}&format=json&limit=1&countrycodes=in`, { headers: { "Accept-Language": "en" } });
      const j = await r.json();
      if (Array.isArray(j) && j.length > 0) {
        setPlaceCoords({ lat: parseFloat(j[0].lat), lon: parseFloat(j[0].lon), tzone: 5.5 });
      }
    } catch { /* ignore geocode failure — server will fall back to Lucknow */ }
  };

  /* ================= redesign: screen-only state + helpers (no effect on PDF/print/save) ================= */
  type ChartView = "D1" | "D9" | "Gochar" | "Varshphal";
  const [chartView, setChartView] = useState<ChartView>("D1");
  const [aspectSel, setAspectSel] = useState<AspectPlanet | null>(null);
  const [activeCat, setActiveCat] = useState("");
  const [dashaOpen, setDashaOpen] = useState(false);

  // close the Records drawer with Escape
  useEffect(() => {
    if (!sideOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSideOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sideOpen]);

  /** Chart data for the on-screen aspect chart, one entry per toggle. The PDF keeps using its own charts. */
  /** precise degree inside the sign: 12°34'56" (from absolute sidereal longitude) */
  const fmtDMS = (lon: number) => {
    const t = Math.round((((lon % 30) + 30) % 30) * 3600); // arc-seconds inside the sign
    const tt = t >= 108000 ? 107999 : t;
    return `${Math.floor(tt / 3600)}°${String(Math.floor((tt % 3600) / 60)).padStart(2, "0")}'${String(tt % 60).padStart(2, "0")}"`;
  };
  const aspectViews = useMemo<Record<ChartView, AspectChartData | null>>(() => {
    const k = kundali as { asc_rashi?: number; ascendant_lon?: number; planets?: KPlanet[] } | null;
    const ok = !!k && Array.isArray(k.planets) && k.planets.length > 0 && typeof k.asc_rashi === "number";
    const mine = (ps: { name: string; color?: string; house: number; deg?: string; retro?: boolean }[]) => ps.map((p) => ({ name: p.name, color: p.color, house: p.house, deg: p.deg, retro: p.retro }));
    let d9: AspectChartData | null = null;
    if (ok && typeof k!.ascendant_lon === "number") {
      try {
        const v = buildVargaChart({ ascendant_lon: k!.ascendant_lon, planets: k!.planets!.map((p) => ({ name: p.name, abbr: p.abbr, color: p.color, lon: p.lon })) }, "D9");
        const lonOf = new Map(k!.planets!.map((p) => [p.name, p.lon]));
        d9 = {
          ascSign: v.ascSign,
          ascDeg: fmtDMS(vargaLongitude(k!.ascendant_lon, "D9")),
          planets: mine(v.planets.map((p) => ({ name: p.name, color: p.color, house: p.house, deg: fmtDMS(vargaLongitude(lonOf.get(p.name) ?? 0, "D9")) }))),
        };
      } catch { d9 = null; }
    }
    return {
      D1: ok ? { ascSign: k!.asc_rashi!, ascDeg: typeof k!.ascendant_lon === "number" ? fmtDMS(k!.ascendant_lon) : undefined, planets: mine(k!.planets!.map((p) => ({ name: p.name, color: p.color, house: p.house, deg: fmtDMS(p.lon), retro: !!p.retro }))) } : null,
      D9: d9,
      // transits are framed on the natal lagna (same as the existing Gochar image)
      Gochar: ok && gocharPlanets?.length ? { ascSign: k!.asc_rashi!, planets: mine(gocharPlanets.map((p) => ({ name: p.name, color: p.color, house: p.house, deg: typeof p.lon === "number" ? fmtDMS(p.lon) : p.degree, retro: p.retrograde }))), ascDeg: typeof k!.ascendant_lon === "number" ? fmtDMS(k!.ascendant_lon) : undefined } : null,
      Varshphal: vp?.kundali?.planets?.length ? { ascSign: vp.kundali.asc_rashi, planets: mine(vp.kundali.planets.map((p) => ({ name: p.name, color: p.color, house: p.house, deg: fmtDMS(p.lon), retro: !!p.retro }))) } : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kundali, gocharPlanets, vp]);
  const curView = aspectViews[chartView];
  const viewTitle = chartView === "D1" ? "Lagna Kundli (D1)" : chartView === "D9" ? "Navamsha (D9)" : chartView === "Gochar" ? "Gochar (current transit)" : `Varshphal${vp ? ` ${vp.year} · Age ${vp.age}` : ""}`;
  const viewEmpty = kundaliState === "loading"
    ? "Generating…"
    : chartView === "D1" || chartView === "D9"
      ? "The kundli appears automatically once the birth details are filled."
      : chartView === "Gochar" ? "The Gochar chart appears once the birth details are filled." : "The Varshphal chart appears once the birth details are filled.";

  /* ---- Graha Upay: category tabs ⇄ `rows` (same Row shape as before; one tab = the row(s) with that planet key) ---- */
  const catTabs = useMemo(() => {
    const base: { key: string; title: string }[] = remedyCats.length
      ? remedyCats.filter((c) => c.enabled !== false)
      : [
          ...PLANETS.map((p) => ({ key: p as string, title: p as string })),
          { key: "Lagna", title: "Lagna" },
          { key: MISC_REMEDY_CATEGORY, title: "Special" },
        ];
    const known = new Set(base.map((c) => c.key));
    // a loaded record may use a category that is no longer in the list — still show it so nothing is hidden
    const extra = rows.map((r) => r.planet).filter((p, i, a) => p && !known.has(p) && a.indexOf(p) === i).map((p) => ({ key: p, title: p }));
    return [...base, ...extra];
  }, [remedyCats, rows]);
  const curCat = catTabs.some((c) => c.key === activeCat) ? activeCat : (catTabs[0]?.key ?? "");
  const catTitle = (key: string) => catTabs.find((c) => c.key === key)?.title ?? key;
  const catRowIdx = (cat: string) => rows.flatMap((r, i) => (r.planet === cat ? [i] : []));
  const catSelectedCount = (cat: string) => new Set(rows.filter((r) => r.planet === cat).flatMap((r) => r.remedies)).size;
  const totalSelected = rows.reduce((n, r) => n + (r.planet ? r.remedies.length : 0), 0);

  /** Drop rows of this category that ended up completely empty (never touches rows that hold data). */
  const pruneCat = (cat: string) =>
    setRows((rs) => {
      const out = rs.filter((r) => !(r.planet === cat && r.remedies.length === 0 && !r.notes.trim()));
      return out.length ? out : [emptyRow()];
    });
  /** Add a row for `cat`, re-using an untouched blank row if there is one. */
  const addCatRow = (rs: Row[], row: Row): Row[] => {
    const blank = rs.findIndex((r) => !r.planet && r.remedies.length === 0 && !r.notes);
    return blank >= 0 ? rs.map((r, i) => (i === blank ? row : r)) : [...rs, row];
  };
  const toggleCatRemedy = (cat: string, title: string) => {
    const idxs = catRowIdx(cat);
    const holders = idxs.filter((i) => rows[i].remedies.includes(title));
    if (holders.length) { holders.forEach((i) => toggleRemedy(i, title)); pruneCat(cat); } // un-check everywhere (duplicate rows too)
    else if (idxs.length) toggleRemedy(idxs[0], title);
    else setRows((rs) => addCatRow(rs, { planet: cat, remedies: [title], notes: "", remedyCounts: {} }));
  };
  const setCatCount = (cat: string, title: string, count: string) => {
    const holder = catRowIdx(cat).find((i) => rows[i].remedies.includes(title));
    if (holder !== undefined) setRemedyCount(holder, title, count);
  };
  const setCatNote = (cat: string, idx: number, value: string) =>
    idx >= 0 ? setRow(idx, { notes: value }) : setRows((rs) => addCatRow(rs, { planet: cat, remedies: [], notes: value, remedyCounts: {} }));

  const genderLabel: Record<string, string> = { "पुरुष": "Male", "स्त्री": "Female", "अन्य": "Other" };

  /* ---- shared look ---- */
  const card = "rx-noprint rounded-2xl border border-[#8a2020]/10 bg-white p-4 shadow-sm sm:p-5";
  const h2 = "text-xl font-extrabold text-[#8a2020]";
  const inp = "w-full rounded-lg border border-[#8a2020]/15 bg-[#fffdf8] px-3 py-2.5 text-base outline-none transition-colors placeholder:text-ink/35 focus:border-[#8a2020] focus:ring-2 focus:ring-[#8a2020]/15 sm:py-2 sm:text-sm";
  const lbl = "mb-1 block text-xs font-bold text-[#8a2020]";
  const barBtn = "rounded-lg px-3 py-2 text-xs font-bold transition-colors disabled:opacity-60 sm:text-sm";
  const ghost = `${barBtn} bg-white/10 text-white hover:bg-white/20`;
  const gold = `${barBtn} bg-[#e8a92e] text-[#4a0d12] hover:bg-[#f0b742]`;
  const HistRow = (c: Consultation) => (
    <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-xs">
      <span className="min-w-0"><b className="block truncate">{c.patientName}</b><span className="text-ink/50">{c.mobile} · {new Date(c.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span></span>
      <button onClick={() => load(c)} className="shrink-0 rounded-md bg-[#8a2020] px-2.5 py-1 font-semibold text-white">Open</button>
    </li>
  );

  /** Zoomed interactive chart (same data as the card). */
  const zoomModal = (close: () => void) => (
    <div className="rx-noprint fixed inset-0 z-[120] grid place-items-center bg-black/70 p-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label={viewTitle} className="relative max-h-[94vh] w-full max-w-[680px] overflow-y-auto rounded-2xl bg-white p-3 sm:p-5" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} aria-label="Close" className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-ink/10 text-ink">✕</button>
        <p className="mb-2 px-8 text-center text-xl font-extrabold text-[#8a2020]">{viewTitle}</p>
        {curView && <AspectChart data={curView} selected={aspectSel} onSelect={setAspectSel} />}
        <div className="mt-3"><AspectChips data={curView} selected={aspectSel} onSelect={setAspectSel} /></div>
        <div className="mt-2"><AspectSummary data={curView} selected={aspectSel} /></div>
        <div className="mt-4"><AspectTable data={curView} /></div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-[#f6efe2] print:bg-white">
      <style>{`@media print { .rx-noprint { display:none !important; } .rx-print-footer { position:fixed; bottom:0; left:0; right:0; } }`}</style>

      {/* ===== MENU + ACTIONS ===== */}
      <div className="rx-noprint bg-[#5f0a14] shadow-md">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
          <span className="shrink-0 text-lg font-extrabold text-white">आचार्य भालचन्द्र डी पाठक</span>
          <button onClick={() => setNavOpen(true)} aria-label="Open menu" aria-expanded={navOpen} className="order-first grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-lg text-white lg:hidden">☰</button>

          {view === "rx" && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 lg:ml-auto">
              <button onClick={() => setSideOpen(true)} className={ghost} aria-haspopup="dialog">🔍 Records · Today ({today.length})</button>
              <button onClick={downloadDigitalPdf} disabled={pdfBusy !== null} className={gold}>{pdfBusy === "digital" ? "Preparing…" : "⬇ Save PDF"}</button>
              <button onClick={openPrintPdf} disabled={pdfBusy !== null} className={ghost}>{pdfBusy === "print" ? "Preparing…" : "🖨 Print"}</button>
              <button onClick={shareWhatsApp} className={ghost}>💬 WhatsApp</button>
              <button onClick={shareEmail} className={ghost}>✉ Email</button>
              <button onClick={save} disabled={saving} className={gold}>{saving ? "Saving…" : "💾 Save"}</button>
              <button onClick={resetAll} className={ghost}>＋ New</button>
              {savedId && <span className="text-xs font-semibold text-emerald-300 sm:text-sm">✓ Saved</span>}
            </div>
          )}
        </div>
      </div>

      <MobileMenu open={navOpen} onClose={() => setNavOpen(false)}>
        <SidebarContent active={view === "milan" ? "Kundali Milan" : view === "birth" ? "Child Birth Kundali" : "Prescription"} onView={setView} astro={!!kundali} onNavigate={() => setNavOpen(false)} />
      </MobileMenu>

      <div className="flex min-w-0 flex-1 lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="rx-noprint sticky top-0 hidden h-screen self-start lg:block">
        <SidebarContent active={view === "milan" ? "Kundali Milan" : view === "birth" ? "Child Birth Kundali" : "Prescription"} onView={setView} astro={!!kundali} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
      {view === "milan" && <KundaliMilan onBack={() => setView("rx")} />}
      {view === "birth" && <BirthChildKundali onBack={() => setView("rx")} />}

      {view === "rx" && (<>
      {/* ===== RECORDS DRAWER (replaces the old fixed sidebar) ===== */}
      {sideOpen && (
        <div className="rx-noprint fixed inset-0 z-[100]" role="presentation">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSideOpen(false)} />
          <aside role="dialog" aria-modal="true" aria-label="Records" className="absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col bg-[#f6efe2] shadow-2xl">
            <div className="flex items-center justify-between bg-[#5f0a14] px-4 py-3 text-white">
              <p className="text-base font-extrabold">Records</p>
              <button onClick={() => setSideOpen(false)} aria-label="Close records" className="grid h-8 w-8 place-items-center rounded-full bg-white/15 hover:bg-white/25">✕</button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-3">
              <div className="rounded-xl border border-ink/10 bg-white p-3 shadow-sm">
                <p className="mb-2 text-sm font-bold text-[#8a2020]">🔎 Search by name or mobile</p>
                <div className="flex gap-2">
                  <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} placeholder="Name / mobile…" className="w-full rounded-lg border border-ink/20 px-2.5 py-1.5 text-sm" />
                  <button onClick={() => search()} className="rounded-lg bg-[#8a2020] px-3 text-sm font-semibold text-white">Search</button>
                </div>
                {results && (
                  <ul className="mt-2 max-h-56 divide-y divide-ink/10 overflow-y-auto">
                    {results.length === 0 ? <li className="py-2 text-xs text-ink/50">Nothing found.</li> : results.map(HistRow)}
                  </ul>
                )}
              </div>
              <div className="rounded-xl border border-ink/10 bg-white p-3 shadow-sm">
                <p className="mb-2 text-sm font-bold text-[#8a2020]">📅 Today&apos;s consultations ({today.length})</p>
                {today.length === 0 ? <p className="text-xs text-ink/50">No consultations today.</p> : (
                  <ul className="max-h-[40vh] divide-y divide-ink/10 overflow-y-auto">{today.map(HistRow)}</ul>
                )}
              </div>
              <div className="rounded-xl border border-ink/10 bg-white p-3 shadow-sm">
                <p className="mb-2 text-sm font-bold text-[#8a2020]">📋 Older records — pick a date</p>
                <input type="date" value={recDate} onChange={(e) => loadByDate(e.target.value)} className="w-full rounded-lg border border-ink/20 px-2.5 py-1.5 text-sm" />
                {dateRecs && (
                  <>
                    <p className="mt-2 text-xs font-semibold text-ink/60">{recDate && fmtDMY(recDate)} — {dateRecs.length} consultation{dateRecs.length === 1 ? "" : "s"}</p>
                    {dateRecs.length === 0 ? (
                      <p className="mt-1 text-xs text-ink/50">No records on this date.</p>
                    ) : (
                      <ul className="mt-1 max-h-[50vh] divide-y divide-ink/10 overflow-y-auto">
                        {dateRecs.map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                            <span className="min-w-0"><b className="block truncate">{c.patientName}</b><span className="text-ink/50">{c.mobile} · {new Date(c.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></span>
                            <span className="flex shrink-0 gap-1">
                              <button onClick={() => load(c)} className="rounded-md bg-[#8a2020] px-2 py-1 font-semibold text-white">Open</button>
                              <button onClick={() => deleteRec(c.id)} title="Delete" aria-label={`Delete record of ${c.patientName}`} className="rounded-md bg-rose-600 px-2 py-1 font-semibold text-white">🗑</button>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-4 px-3 py-4">
        {/* ===== CLIENT CARD (full width) ===== */}
        <section className={card} aria-label="Client details">
          <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-[1.5fr_1.3fr_.8fr_1fr_.8fr_1.2fr]">
            <div><label className={lbl}>Client name</label><input className={inp} value={patientName} onChange={(e) => setPatientName(e.target.value)} /></div>
            <div><label className={lbl}>Mobile <span className="font-normal text-ink/45">(optional)</span></label><input className={inp} value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
            <div>
              <label className={lbl}>Gender</label>
              <select className={inp} value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="">—</option>
                <option value="पुरुष">Male</option>
                <option value="स्त्री">Female</option>
                <option value="अन्य">Other</option>
                {gender && !genderLabel[gender] && <option value={gender}>{gender}</option>}
              </select>
            </div>
            <div><label className={lbl}>Date of birth</label><input type="text" inputMode="numeric" placeholder="DD/MM/YYYY" maxLength={10} className={inp} value={dobText} onChange={(e) => onDobChange(e.target.value)} /></div>
            <div><label className={lbl}>Time of birth</label><input type="time" className={inp} value={tob} onChange={(e) => setTob(e.target.value)} /></div>
            <div>
              <label className={lbl}>Birth place</label>
              <input
                list="rx-cities"
                className={inp}
                value={place}
                onChange={(e) => { setPlace(e.target.value); setPlaceCoords(null); }}
                onBlur={(e) => { if (e.target.value.trim().length >= 2) geocodePlace(e.target.value.trim()); }}
              />
              <datalist id="rx-cities">{CITIES.map((c) => <option key={c.name} value={c.name} />)}</datalist>
            </div>
          </div>
          <p suppressHydrationWarning className="mt-2 text-xs text-ink/50">Date: {fmtDMY(ymdLocal(now))} · Time: {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}</p>
        </section>

        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {/* ================= LEFT COLUMN ================= */}
          <div className="min-w-0 space-y-4">
            {/* ---- Kundli ---- */}
            <section className={card} aria-labelledby="kundli-heading">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="kundli-heading" className={h2}>Kundli</h2>
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Chart type">
                  {([["D1", "D1 Lagna"], ["D9", "D9"], ["Gochar", "Gochar"], ["Varshphal", "Varshphal"]] as [ChartView, string][]).map(([k, label]) => (
                    <button
                      key={k}
                      role="tab"
                      aria-selected={chartView === k}
                      onClick={() => setChartView(k)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors ${chartView === k ? "border-[#6d1414] bg-[#6d1414] text-white" : "border-[#c8902c]/50 bg-white text-[#8a2020] hover:bg-[#fdf3d6]"}`}
                    >{label}</button>
                  ))}
                  <button
                    onClick={() => (chartView === "Gochar" ? setGocharZoom(true) : setZoom(true))}
                    disabled={!curView}
                    className="rounded-full border border-[#c8902c]/50 bg-white px-3.5 py-1.5 text-sm font-bold text-[#8a2020] hover:bg-[#fdf3d6] disabled:opacity-40"
                  >⤢ Zoom</button>
                </div>
              </div>
              <p className="mb-2 text-xs text-ink/55">{viewTitle}</p>
              <div className="mx-auto w-full max-w-[560px] rounded-xl border-2 border-[#7a1020]/20 bg-[#fffbf2] p-1.5 sm:p-2">
                {curView
                  ? <AspectChart data={curView} selected={aspectSel} onSelect={setAspectSel} />
                  : <div className="grid aspect-square w-full place-items-center px-4 text-center text-sm text-ink/45">{viewEmpty}</div>}
              </div>
              <div className="mt-3"><AspectChips data={curView} selected={aspectSel} onSelect={setAspectSel} /></div>
              <div className="mt-3"><AspectSummary data={curView} selected={aspectSel} /></div>
              {curView && <div className="mt-4"><p className="mb-1.5 text-sm font-extrabold text-[#8a2020]">Planet positions (exact degree in sign)</p><AspectTable data={curView} /></div>}
            </section>

            {/* ---- Charts to print in PDF (+ Varshphal age) ---- */}
            <VargaCharts
              kundali={kundali}
              included={pdfVargas}
              onIncludedChange={setPdfVargas}
              footer={
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <div>
                    <label className={lbl} htmlFor="vp-age">Varshphal age for PDF</label>
                    <input
                      id="vp-age"
                      type="number" min={1} max={120} inputMode="numeric" className={`${inp} w-28`} value={vpAge}
                      onChange={(e) => { vpManual.current = true; setVpAge(e.target.value); }}
                    />
                  </div>
                  <button type="button" className="rounded-lg border border-[#8a2020]/40 px-3.5 py-2 text-sm font-bold text-[#8a2020] hover:bg-[#fdf3d6]"
                    onClick={() => { if (vpCur) { vpManual.current = true; setVpAge(vpCur); } }}>
                    Current age
                  </button>
                  <p className="pb-2 text-xs text-ink/60">
                    {vp ? `In PDF: Varshphal ${vp.year} · Age ${vp.age} · Solar return ${vp.date}` : "The Varshphal chart is created once the birth details are filled."}
                  </p>
                </div>
              }
            />

            {/* ---- Dasha · Dosha · Yog ---- */}
            <section className={card} aria-labelledby="dasha-heading">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id="dasha-heading" className={h2}>Dasha · Dosha · Yog</h2>
                <span className="shrink-0 text-xs text-ink/50">auto-filled, editable</span>
              </div>
              <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-3">
                {([
                  ["mahadasha", "Mahadasha", mahadasha, setMahadasha],
                  ["antardasha", "Antardasha", antardasha, setAntardasha],
                  ["pratyantar", "Pratyantar", pratyantar, setPratyantar],
                ] as [string, string, string, (v: string) => void][]).map(([key, label, val, set]) => (
                  <div key={key}>
                    <label className={lbl}>{label}</label>
                    <input className={inp} value={val} onChange={(e) => { markDasha(key); set(e.target.value); }} />
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 min-[460px]:grid-cols-2">
                {([
                  ["dosha", "Dosha", dosha, setDosha],
                  ["yog", "Yog", yog, setYog],
                ] as [string, string, string, (v: string) => void][]).map(([key, label, val, set]) => (
                  <div key={key}>
                    <label className={lbl}>{label}</label>
                    <input className={inp} value={val} onChange={(e) => { markDasha(key); set(e.target.value); }} />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setDashaOpen((v) => !v)}
                aria-expanded={dashaOpen}
                disabled={!fullDasha}
                title={fullDasha ? undefined : "Available once the birth details are filled"}
                className="mt-4 rounded-lg border border-[#8a2020]/40 px-3.5 py-2 text-sm font-bold text-[#8a2020] hover:bg-[#fdf3d6] disabled:opacity-50"
              >{dashaOpen ? "▾" : "▸"} Full Vimshottari Dasha</button>

              {/* ── Full Vimshottari Dasha tree: Maha > Antar > Pratyantar ── */}
              {fullDasha && dashaOpen && (
                <div className="mt-3 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
                  <div className="flex items-center justify-between bg-gradient-to-r from-[#6d1414] to-[#a01414] px-4 py-3">
                    <p className="text-base font-bold text-white">Vimshottari Dasha</p>
                    <div className="flex gap-2 text-[10px]">
                      <span className="rounded-full bg-amber-400 px-2 py-0.5 font-bold text-white">Current</span>
                      <span className="rounded-full bg-white/30 px-2 py-0.5 text-white">Past</span>
                      <span className="rounded-full bg-blue-400 px-2 py-0.5 font-bold text-white">Future</span>
                    </div>
                  </div>

                  <div className="divide-y divide-ink/10">
                    {fullDasha.map((maha) => {
                      const mahaKey = maha.lord;
                      const isExpanded = !!expandedMaha[mahaKey];
                      const isCurr = maha.status === "current";
                      const isPast = maha.status === "past";
                      const isFut = maha.status === "future";
                      const rowBg = isCurr ? "bg-amber-50" : isPast ? "bg-white" : "bg-blue-50/40";
                      const dotColor = isCurr ? "bg-amber-500" : isPast ? "bg-ink/25" : "bg-blue-400";
                      const titleCl = isCurr ? "text-amber-800 font-extrabold" : isPast ? "text-ink/45 font-semibold" : "text-blue-700 font-bold";

                      return (
                        <div key={mahaKey} className={rowBg}>
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-ink/5"
                            onClick={() => setExpandedMaha((p) => ({ ...p, [mahaKey]: !p[mahaKey] }))}
                          >
                            <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${dotColor}`} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`text-sm ${titleCl}`}>{enName(maha.lord)} Mahadasha</span>
                                {isCurr && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-white">● Now</span>}
                                {isFut && <span className="rounded-full bg-blue-400/20 px-2 py-0.5 text-[9px] font-semibold text-blue-600">Upcoming</span>}
                              </div>
                              <p className="mt-0.5 text-[11px] text-ink/45">{fmtDate(maha.start)} → {fmtDate(maha.end)}</p>
                            </div>
                            <span className={`shrink-0 text-[13px] transition-transform ${isExpanded ? "rotate-90" : ""} text-ink/40`}>▶</span>
                          </button>

                          {isExpanded && (
                            <div className="border-t border-ink/10 bg-white/60 pb-1">
                              {maha.antars.map((antar) => {
                                const antarKey = `${mahaKey}-${antar.lord}`;
                                const antarExpanded = !!expandedAntar[antarKey];
                                const aCurr = antar.isCurrent;
                                return (
                                  <div key={antar.lord} className={`mx-3 my-1 overflow-hidden rounded-lg border ${aCurr ? "border-amber-300 bg-amber-50" : "border-ink/10 bg-white"}`}>
                                    <button
                                      type="button"
                                      aria-expanded={antarExpanded}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-left"
                                      onClick={() => setExpandedAntar((p) => ({ ...p, [antarKey]: !p[antarKey] }))}
                                    >
                                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${aCurr ? "bg-amber-500" : "bg-ink/20"}`} />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1">
                                          <span className={`text-[12px] font-semibold ${aCurr ? "text-amber-800" : "text-ink/65"}`}>{enName(antar.lord)} Antardasha</span>
                                          {aCurr && <span className="rounded bg-amber-500 px-1.5 py-px text-[9px] font-bold text-white">Running</span>}
                                        </div>
                                        <p className="text-[10px] text-ink/40">{fmtDate(antar.start)} → {fmtDate(antar.end)}</p>
                                      </div>
                                      <span className={`shrink-0 text-[11px] transition-transform ${antarExpanded ? "rotate-90" : ""} text-ink/30`}>▶</span>
                                    </button>

                                    {antarExpanded && (
                                      <div className="border-t border-ink/10 px-3 pb-2 pt-1">
                                        {antar.pratyantars.map((prat) => (
                                          <div
                                            key={prat.lord}
                                            className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[11px] ${
                                              prat.isCurrent ? "my-0.5 bg-amber-100 font-bold text-amber-900 ring-1 ring-amber-400/50" : "text-ink/55"
                                            }`}
                                          >
                                            <div className="flex items-center gap-1.5">
                                              {prat.isCurrent && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                                              <span>{enName(prat.lord)} Pratyantar</span>
                                              {prat.isCurrent && <span className="rounded bg-amber-500 px-1 py-px text-[8px] font-bold text-white">Now</span>}
                                            </div>
                                            <span className="text-[10px] text-ink/40">{fmtDate(prat.start)} → {fmtDate(prat.end)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* ================= RIGHT COLUMN ================= */}
          <div className="min-w-0 space-y-4">
            {/* ---- Graha Upay (Remedies) ---- */}
            <section className={card} aria-labelledby="upay-heading">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id="upay-heading" className={h2}>Graha Upay (Remedies)</h2>
                <span className="shrink-0 text-xs text-ink/50">{totalSelected} selected</span>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Remedy categories">
                {catTabs.map((c) => {
                  const n = catSelectedCount(c.key);
                  const on = c.key === curCat;
                  return (
                    <button
                      key={c.key}
                      role="tab"
                      aria-selected={on}
                      onClick={() => setActiveCat(c.key)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${on ? "border-[#6d1414] bg-[#6d1414] text-white" : n ? "border-[#c8902c] bg-[#fdf3d6] text-[#6d1414]" : "border-[#c8902c]/40 bg-white text-ink/80 hover:border-[#8a2020]/50"}`}
                    >{c.title}{n > 0 ? ` (${n})` : ""}</button>
                  );
                })}
              </div>

              {curCat && (
                <>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {remediesFor(curCat).length === 0 && <p className="text-xs text-ink/45 sm:col-span-2">Add remedies for this category in Admin.</p>}
                    {remediesFor(curCat).map((r) => {
                      const holder = catRowIdx(curCat).find((i) => rows[i].remedies.includes(r.title));
                      const checked = holder !== undefined;
                      return (
                        <div key={r.id} className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${checked ? "border-[#c8902c] bg-[#fdf0cf]" : "border-ink/15 bg-white"}`}>
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                            <input type="checkbox" className="h-4 w-4 shrink-0 accent-[#6d1414]" checked={checked} onChange={() => toggleCatRemedy(curCat, r.title)} />
                            <span className="min-w-0 break-words text-sm">{r.title}</span>
                          </label>
                          {checked && countOptions.length > 0 && (
                            <select
                              className="shrink-0 rounded-md border border-ink/20 bg-white px-1.5 py-0.5 text-xs font-semibold"
                              value={rows[holder!].remedyCounts?.[r.title] || ""}
                              onChange={(e) => setCatCount(curCat, r.title, e.target.value)}
                              aria-label={`Count for ${r.title}`}
                              title="Count / times (optional)"
                            >
                              <option value="">Count</option>
                              {countOptions.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* one note per row of this category (normally one; old records with duplicate categories keep every note) */}
                  {(catRowIdx(curCat).length ? catRowIdx(curCat) : [-1]).map((ri, n) => (
                    <div key={`${curCat}-${n}`} className="mt-3">
                      <label className={lbl}>Note for {catTitle(curCat)}{n > 0 ? ` (${n + 1})` : ""}</label>
                      <input
                        className={inp}
                        placeholder="Write a note…"
                        value={ri >= 0 ? rows[ri].notes : ""}
                        onChange={(e) => setCatNote(curCat, ri, e.target.value)}
                        onBlur={() => pruneCat(curCat)}
                      />
                    </div>
                  ))}
                </>
              )}

              {/* every selection, removable */}
              {totalSelected > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {rows.flatMap((r, i) => (r.planet ? r.remedies.map((t) => ({ i, t, r })) : [])).map(({ i, t, r }) => (
                    <span key={`${i}-${t}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#6d1414] px-3 py-1 text-xs font-semibold text-white">
                      <span className="min-w-0 break-words">{catTitle(r.planet)}: {remedyLine(r, t)}</span>
                      <button type="button" onClick={() => { toggleRemedy(i, t); pruneCat(r.planet); }} aria-label={`Remove ${t}`} className="shrink-0 text-white/80 hover:text-white">✕</button>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* ---- Anushthan ---- */}
            <section className={card} aria-labelledby="anu-heading">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id="anu-heading" className={h2}>Anushthan</h2>
                <span className="shrink-0 text-xs text-ink/50">only the first 3 print in PDF</span>
              </div>
              {anushthanCatalog.length === 0 ? (
                <p className="text-xs text-ink/45">Add anushthan in Admin → “Anushthan”, then search for it here.</p>
              ) : (
                <>
                  <input
                    className={inp}
                    value={anuQuery}
                    onChange={(e) => setAnuQuery(e.target.value)}
                    placeholder="🔍 Search anushthan… (type at least 3 letters)"
                  />
                  {anuQuery.trim().length >= 3 && (() => {
                    const q = anuQuery.trim().toLowerCase();
                    // search matches BOTH the English admin text and its Hindi form
                    const matches = anushthanCatalog.filter((a) => {
                      const hi = anuHi(a);
                      return `${a.title} ${a.purpose} ${a.dakshina} ${hi.title} ${hi.purpose}`.toLowerCase().includes(q);
                    });
                    return (
                      <ul className="mt-1 max-h-56 divide-y divide-ink/10 overflow-y-auto rounded-lg border border-ink/15 bg-white shadow-sm">
                        {matches.length === 0 ? (
                          <li className="px-3 py-2 text-xs text-ink/45">No anushthan found.</li>
                        ) : matches.map((a) => {
                          const hi = anuHi(a);
                          const on = anushthanRows.some((r) => r.title === hi.title);
                          return (
                            <li key={a.id}>
                              <button type="button" onClick={() => toggleAnushthan(a)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[#8a2020]/5">
                                <span><b>{hi.title}</b><span className="text-ink/55"> · {hi.purpose} · {hi.dakshina}</span></span>
                                <span className={`shrink-0 text-xs font-bold ${on ? "text-emerald-600" : "text-[#8a2020]"}`}>{on ? "✓ Added" : "＋ Add"}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    );
                  })()}
                  {/* chosen chips — this is the order used in PDF/print */}
                  {anushthanRows.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {anushthanRows.map((r, idx) => (
                        <span key={r.title} className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${idx < 3 ? "bg-[#6d1414] text-white" : "bg-ink/10 text-ink/55"}`}>
                          <span className="min-w-0 break-words">{idx + 1}. {r.title}</span>
                          <button type="button" onClick={() => setAnushthanRows((rs) => rs.filter((x) => x.title !== r.title))} aria-label={`Remove ${r.title}`} className="shrink-0 opacity-80 hover:opacity-100">✕</button>
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* ---- Gemstones ---- */}
            <section className={card} aria-labelledby="gem-heading">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id="gem-heading" className={h2}>Gemstones</h2>
                {gems.length === 1 && gemPrice(gems[0]) && <span className="shrink-0 text-sm text-ink/60">Price: <b className="text-xl text-[#8a2020]">{gemPrice(gems[0])}</b></span>}
              </div>
              <div className="space-y-4">
                {gems.map((g, i) => (
                  <div key={i} className={gems.length > 1 ? "rounded-xl border border-[#8a2020]/15 p-3" : ""}>
                    {gems.length > 1 && (
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-ink/70">Gemstone {i + 1}</span>
                        {gemPrice(g) && <span className="text-sm text-ink/60">Price: <b className="text-base text-[#8a2020]">{gemPrice(g)}</b></span>}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div><label className={lbl}>Planet</label><select className={inp} value={g.planet} onChange={(e) => loadGemInto(i, e.target.value)}><option value="">—</option>{PLANETS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                      <div><label className={lbl}>Stone</label><input className={inp} value={g.stone} onChange={(e) => setGemAt(i, { stone: e.target.value })} /></div>
                      <div><label className={lbl}>Weight</label><input className={inp} value={g.weight} onChange={(e) => setGemAt(i, { weight: e.target.value })} /></div>
                      <div><label className={lbl}>Metal</label><input className={inp} value={g.metal} onChange={(e) => setGemAt(i, { metal: e.target.value })} /></div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                      <div><label className={lbl}>Finger</label><input className={inp} value={g.finger} onChange={(e) => setGemAt(i, { finger: e.target.value })} /></div>
                      <div><label className={lbl}>Day</label><input className={inp} value={g.day} onChange={(e) => setGemAt(i, { day: e.target.value })} /></div>
                      <div><label className={lbl}>Rudraksha</label><input className={inp} value={g.rudraksha || ""} onChange={(e) => setGemAt(i, { rudraksha: e.target.value })} placeholder="e.g. 7 Mukhi" /></div>
                      <div><label className={lbl}>Carat / Ratti</label><select className={inp} value={g.carat || ""} onChange={(e) => setGemAt(i, { carat: e.target.value })}><option value="">—</option>{carats.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}</select></div>
                      <div><label className={lbl}>Grade</label><select className={inp} value={g.grade || ""} onChange={(e) => setGemAt(i, { grade: e.target.value })}><option value="">— (A)</option>{gemGrades.map((gr) => <option key={gr.id} value={gr.title}>{gr.title}</option>)}</select></div>
                    </div>
                    {!!g.rates?.length && (
                      <div className="mt-3">
                        <label className={lbl}>Select price</label>
                        <select
                          className={inp}
                          value={g.rates.find((r) => r.label === g.rateLabel)?.id || ""}
                          onChange={(e) => selectGemRate(i, e.target.value)}
                        >
                          <option value="">— Choose —</option>
                          {g.rates.map((r) => (
                            <option key={r.id} value={r.id}>{r.label} — ₹{r.price.toLocaleString("en-IN")}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {!gemPrice(g) && <p className="mt-2 text-xs text-ink/40">Choose carat &amp; grade → the price fills in automatically (set the rates in Admin).</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {i === gems.length - 1 && (
                        <button type="button" onClick={() => setGems((gs) => [...gs, blankGem()])} className="rounded-lg border border-[#8a2020]/40 px-3.5 py-1.5 text-sm font-bold text-[#8a2020] hover:bg-[#fdf3d6]">＋ Add gemstone</button>
                      )}
                      <button type="button" onClick={() => setGems((gs) => (gs.length > 1 ? gs.filter((_, idx) => idx !== i) : [blankGem()]))} className="rounded-lg border border-[#8a2020]/40 px-3.5 py-1.5 text-sm font-bold text-[#8a2020] hover:bg-rose-50">✕ Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ---- Additional notes ---- */}
            <section className={card}>
              <label className={lbl} htmlFor="rx-notes">Additional notes</label>
              <textarea id="rx-notes" className={inp} rows={3} placeholder="Write here…" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </section>
          </div>
        </div>
      </main>

      </>)}

      </div>
      </div>

      {/* zoom modals — interactive chart, same data as the Kundli card */}
      {zoom && curView && zoomModal(() => setZoom(false))}
      {gocharZoom && curView && zoomModal(() => setGocharZoom(false))}

      {/* print doc */}
      {view === "rx" && portal && createPortal(
        <div className="hidden print:block">
          <div className="relative mx-auto min-h-[297mm] w-[210mm] overflow-hidden bg-white text-[#222]">
            <img src="/prescription/letterhead-vda.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-fill" />
            <div className="relative z-10 px-6 pt-[48mm] pb-[42mm] text-sm">
              <div className="grid grid-cols-3 gap-x-4 gap-y-1">
                <p><b>ग्राहक:</b> {patientName}</p><p><b>मोबाइल:</b> {mobile}</p><p><b>लिंग:</b> {gender}</p>
                <p><b>जन्म तिथि:</b> {fmtDMY(dob)}</p><p><b>समय:</b> {tob}</p><p><b>स्थान:</b> {place}</p>
                <p><b>दिनांक:</b> {fmtDMY(ymdLocal(now))}</p>
              </div>
              <div className="mt-3 grid grid-cols-[1.1fr,1fr] gap-4">
                <div>
                  <p className="font-bold text-[#a01414]">लग्न कुण्डली</p>
                  <div className="grid aspect-square w-full max-w-[95mm] place-items-center border-2 border-[#a01414]/70 p-1">{chart ? <img src={chart} alt="कुण्डली" className="h-full w-full object-contain" /> : null}</div>
                </div>
                <div className="space-y-1 text-sm">
                  <p><b>महादशा —</b> {mahadasha}</p><p><b>अन्तर्दशा —</b> {antardasha}</p><p><b>प्र० दशा —</b> {pratyantar}</p><p><b>दोष —</b> {dosha}</p><p><b>योग —</b> {yog}</p>
                </div>
              </div>
              {/* Dasha tree in print — Mahadasha → Antardasha → Pratyantar */}
              {fullDasha && (() => {
                const currMaha = fullDasha.find((x) => x.status === "current");
                if (!currMaha) return null;
                return (
                  <div className="mt-3 text-[11px]">
                    <p className="font-bold text-[#a01414] text-sm mb-1">विम्शोत्तरी दशा — विस्तार</p>
                    <p className="font-semibold text-[#6d1414]">
                      {currMaha.lord} महादशा ({fmtDate(currMaha.start)} → {fmtDate(currMaha.end)})
                    </p>
                    <div className="pl-3 mt-1 space-y-1">
                      {currMaha.antars.map((antar) => (
                        <div key={antar.lord}>
                          <p className={`font-semibold ${antar.isCurrent ? "text-[#a01414]" : "text-ink/60"}`}>
                            {antar.isCurrent ? "▶ " : "  "}{antar.lord} अन्तर्दशा ({fmtDate(antar.start)} → {fmtDate(antar.end)})
                          </p>
                          {antar.isCurrent && (
                            <div className="pl-4 mt-0.5 space-y-0.5">
                              {antar.pratyantars.map((prat) => (
                                <p key={prat.lord} className={prat.isCurrent ? "font-bold text-[#6d1414]" : "text-ink/50"}>
                                  {prat.isCurrent ? "● " : "  "}{prat.lord} प्र०दशा ({fmtDate(prat.start)} → {fmtDate(prat.end)})
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
              {rows.some((r) => r.planet) && (
                <table className="mt-3 w-full border-collapse text-[12px]">
                  <thead><tr className="bg-[#f2e4d6] text-left"><th className="border border-ink/20 px-2 py-1">ग्रह</th><th className="border border-ink/20 px-2 py-1">उपाय</th><th className="border border-ink/20 px-2 py-1">टिप्पणी</th></tr></thead>
                  <tbody>{rows.filter((r) => r.planet).map((r, i) => (<tr key={i}><td className="border border-ink/20 px-2 py-1 align-top">{r.planet}</td><td className="border border-ink/20 px-2 py-1 align-top">{r.remedies.map((x, j) => <div key={j}>• {remedyLine(r, x)}</div>)}</td><td className="border border-ink/20 px-2 py-1 align-top">{r.notes}</td></tr>))}</tbody>
                </table>
              )}
              {gems.some((g) => g.stone) && (
                <div className="mt-3 space-y-1">
                  {gems.filter((g) => g.stone).map((g, i) => (
                    <div key={i} className="rounded border border-[#a01414]/40 p-2 text-[12px]"><b className="text-[#a01414]">रत्न:</b> {g.planet} → {g.stone} · {g.weight} · {g.metal} · {g.finger} · {g.day}{gemPrice(g) ? ` · मूल्य: ${gemPrice(g)}` : ""}</div>
                  ))}
                </div>
              )}
              {notes && <p className="mt-2 text-[12px]"><b>टिप्पणी:</b> {notes}</p>}
            </div>
          </div>
        </div>,
        portal
      )}
    </div>
  );
}
