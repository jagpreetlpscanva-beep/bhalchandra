/**
 * One-call analysis used by the Chart / Yog / Dosha / Dasha / Ashtakvarg pages.
 * Built on the SAME computeKundli() the prescription pad uses, so every page agrees with the pad.
 */
import { computeKundli, computeFullDasha, type MahaDasha } from "../vedic";
import { vargaSign } from "../varga";
import { HI_TO_EN, PLANET_HI, SIGN_LORD, SIGNS_EN, birthInstantUTC, type BirthInput, type PlanetName, type RahuMode } from "./core";
import { AV_PLANETS, computeAshtakvarga, computeTransit, type AvPlanet, type AvResult, type TransitRow } from "./ashtakvarga";

export type Dignity = "Exalted" | "Own" | "Debilitated" | "Neutral" | "—";

export interface APlanet {
  en: PlanetName; hi: string; abbr: string; color: string;
  lon: number; sign: number; signName: string; house: number; degree: string;
  retro: boolean; nakshatra: string; nakshatraLord: string; pada: number;
  navamsa: number; dignity: Dignity;
}
export interface Yog { id: string; name: string; hindi: string; category: string; kind: "good" | "bad" | "mixed"; strength: "Strong" | "Moderate" | "Weak"; reason: string; effect: string }
export interface Dosha { id: string; name: string; hindi: string; present: boolean; severity: "None" | "Low" | "Medium" | "High"; reason: string; cancellation: string[]; remedies: string[] }

export interface Analysis {
  ascSign: number; ascName: string; ascDegree: string; ascNavamsa: number;
  moonSign: number; moonNakshatra: string; moonPada: number;
  planets: APlanet[];
  yogs: Yog[];
  doshas: Dosha[];
  dasha: MahaDasha[];
  dashaBalance: { lord: string; years: number; months: number; days: number };
  ashtakvarga: AvResult;
  transit: TransitRow[];
  transitAt: string;
}

const EXALT: Partial<Record<PlanetName, number>> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const BENEFICS: PlanetName[] = ["Mercury", "Jupiter", "Venus"];
const MALEFICS: PlanetName[] = ["Sun", "Mars", "Saturn", "Rahu", "Ketu"];
const SEVEN: PlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const mod12 = (n: number) => ((n % 12) + 12) % 12;
const fmtDeg = (lon: number) => { const d = ((lon % 30) + 30) % 30; const deg = Math.floor(d); return `${deg}°${String(Math.floor((d - deg) * 60)).padStart(2, "0")}'`; };

function dignityOf(en: PlanetName, sign: number): Dignity {
  if (en === "Rahu" || en === "Ketu") return "—";
  if (EXALT[en] === sign) return "Exalted";
  if (mod12((EXALT[en] ?? 0) + 6) === sign) return "Debilitated";
  if (SIGN_LORD[sign] === en) return "Own";
  return "Neutral";
}

/** Parashari drishti: everyone 7th; Mars 4,8; Jupiter 5,9; Saturn 3,10. */
function aspectsSign(p: APlanet, sign: number): boolean {
  const off = mod12(sign - p.sign) + 1;
  if (off === 7) return true;
  if (p.en === "Mars") return off === 4 || off === 8;
  if (p.en === "Jupiter") return off === 5 || off === 9;
  if (p.en === "Saturn") return off === 3 || off === 10;
  return false;
}

/* ---------------- yogs ---------------- */

function findYogs(pl: APlanet[], asc: number): Yog[] {
  const P = (n: PlanetName) => pl.find((x) => x.en === n)!;
  const out: Yog[] = [];
  const add = (y: Yog) => out.push(y);
  const hFromAsc = (s: number) => mod12(s - asc) + 1;
  const lordOfHouse = (h: number) => SIGN_LORD[mod12(asc + h - 1)];
  const moon = P("Moon"), sun = P("Sun");
  const fromMoon = (p: APlanet) => mod12(p.sign - moon.sign) + 1;
  const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12];
  const inK = (h: number) => KENDRA.includes(h);

  // Pancha Mahapurusha
  const mp: [PlanetName, string, string, string][] = [
    ["Mars", "Ruchaka", "रुचक योग", "Courage, leadership, commanding presence."],
    ["Mercury", "Bhadra", "भद्र योग", "Sharp intellect, speech, business skill."],
    ["Jupiter", "Hamsa", "हंस योग", "Wisdom, righteousness, respect and good fortune."],
    ["Venus", "Malavya", "मालव्य योग", "Comfort, luxury, artistic talent, happy partnership."],
    ["Saturn", "Sasha", "शश योग", "Authority, discipline, rise through sustained effort."],
  ];
  for (const [n, name, hindi, effect] of mp) {
    const p = P(n); const d = p.dignity;
    if (inK(p.house) && (d === "Own" || d === "Exalted")) add({ id: name.toLowerCase(), name: `${name} Yoga`, hindi, category: "Pancha Mahapurusha", kind: "good", strength: "Strong", reason: `${n} is ${d.toLowerCase()} in ${p.signName}, house ${p.house} (kendra).`, effect });
  }

  // Gajakesari
  const jup = P("Jupiter");
  if (inK(fromMoon(jup))) {
    const weak = jup.dignity === "Debilitated" || moon.dignity === "Debilitated";
    add({ id: "gajakesari", name: "Gajakesari Yoga", hindi: "गजकेसरी योग", category: "Chandra", kind: "good", strength: weak ? "Weak" : "Strong", reason: `Jupiter is in house ${fromMoon(jup)} from the Moon (kendra)${weak ? ", but one of them is debilitated" : ""}.`, effect: "Reputation, intelligence, lasting prosperity and respect." });
  }
  // Budhaditya
  const mer = P("Mercury");
  if (sun.sign === mer.sign) add({ id: "budhaditya", name: "Budhaditya Yoga", hindi: "बुधादित्य योग", category: "Surya", kind: "good", strength: Math.abs(sun.lon - mer.lon) < 8 ? "Weak" : "Moderate", reason: `Sun and Mercury together in ${sun.signName}${Math.abs(sun.lon - mer.lon) < 8 ? " (Mercury close to the Sun — combust, results reduced)" : ""}.`, effect: "Intelligence, analytical skill, success in education and career." });
  // Chandra-Mangal, Guru-Mangal
  const mars = P("Mars");
  if (moon.sign === mars.sign) add({ id: "chandra-mangal", name: "Chandra-Mangal Yoga", hindi: "चंद्र-मंगल योग", category: "Dhana", kind: "mixed", strength: "Moderate", reason: `Moon and Mars together in ${moon.signName}.`, effect: "Earning power and drive through own effort; emotions can run hot." });
  if (jup.sign === mars.sign) add({ id: "guru-mangal", name: "Guru-Mangal Yoga", hindi: "गुरु-मंगल योग", category: "Dhana", kind: "good", strength: "Moderate", reason: `Jupiter and Mars together in ${jup.signName}.`, effect: "Courage guided by wisdom; success in land, law, teaching or administration." });

  // Neecha Bhanga
  for (const n of SEVEN) {
    const p = P(n); if (p.dignity !== "Debilitated") continue;
    const disp = P(SIGN_LORD[p.sign]), exLord = P(SIGN_LORD[EXALT[n]!]);
    const kend = (x: APlanet) => inK(hFromAsc(x.sign)) || inK(mod12(x.sign - moon.sign) + 1);
    const why: string[] = [];
    if (disp.en !== n && kend(disp)) why.push(`its dispositor ${disp.en} is in a kendra from Lagna/Moon`);
    if (exLord.en !== n && kend(exLord)) why.push(`the lord of its exaltation sign (${exLord.en}) is in a kendra from Lagna/Moon`);
    if (why.length) add({ id: `nbry-${n}`, name: `Neecha Bhanga Raja Yoga (${n})`, hindi: "नीचभंग राज योग", category: "Raja", kind: "good", strength: why.length > 1 ? "Strong" : "Moderate", reason: `${n} is debilitated in ${p.signName}, but ${why.join(" and ")}.`, effect: "The weakness turns into strength — a late but real rise." });
  }

  // Raja yoga: kendra lord + trikona lord connected
  const connected = (a: PlanetName, b: PlanetName): string | null => {
    const A = P(a), B = P(b);
    if (A.sign === B.sign) return `conjunct in ${A.signName}`;
    if (SIGN_LORD[A.sign] === b && SIGN_LORD[B.sign] === a) return "exchange signs (parivartana)";
    if (aspectsSign(A, B.sign) && aspectsSign(B, A.sign)) return "mutual aspect";
    return null;
  };
  const seen = new Set<string>();
  for (const k of KENDRA) for (const t of TRIKONA) {
    const kl = lordOfHouse(k), tl = lordOfHouse(t);
    if (kl === tl) continue;
    const key = [kl, tl].sort().join("-"); if (seen.has(key)) continue;
    const c = connected(kl, tl); if (!c) continue;
    seen.add(key);
    add({ id: `raja-${key}`, name: `Raja Yoga (${kl} + ${tl})`, hindi: "राज योग", category: "Raja", kind: "good", strength: "Moderate", reason: `${kl} (lord of house ${k}) and ${tl} (lord of house ${t}) ${c}.`, effect: "Status, authority and recognition, especially in their dasha periods." });
  }
  // Yogakaraka
  for (const n of SEVEN) {
    const owned = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((h) => lordOfHouse(h) === n);
    if (owned.some((h) => [4, 7, 10].includes(h)) && owned.some((h) => [5, 9].includes(h)))
      add({ id: `yogakaraka-${n}`, name: `Yogakaraka ${n}`, hindi: "योगकारक ग्रह", category: "Raja", kind: "good", strength: "Moderate", reason: `${n} rules both a kendra and a trikona (houses ${owned.join(", ")}) for this Lagna.`, effect: "A naturally powerful benefic for this chart; its dasha is usually productive." });
  }
  // Dharma-Karmadhipati
  { const l9 = lordOfHouse(9), l10 = lordOfHouse(10); const c = l9 !== l10 ? connected(l9, l10) : null;
    if (c) add({ id: "dharma-karma", name: "Dharma-Karmadhipati Yoga", hindi: "धर्म-कर्माधिपति योग", category: "Raja", kind: "good", strength: "Strong", reason: `9th lord ${l9} and 10th lord ${l10} ${c}.`, effect: "Fortune and career support each other; rise through righteous work." }); }

  // Dhana yoga (2nd/11th lord linked with 1/5/9 lords)
  const dseen = new Set<string>();
  for (const a of [2, 11]) for (const b of [1, 5, 9]) {
    const la = lordOfHouse(a), lb = lordOfHouse(b); if (la === lb) continue;
    const key = [la, lb].sort().join("-"); if (dseen.has(key) || seen.has(key)) continue;
    const c = connected(la, lb); if (!c) continue;
    dseen.add(key);
    add({ id: `dhana-${key}`, name: `Dhana Yoga (${la} + ${lb})`, hindi: "धन योग", category: "Dhana", kind: "good", strength: "Moderate", reason: `Lord of house ${a} (${la}) and lord of house ${b} (${lb}) ${c}.`, effect: "Wealth accumulation and steady income." });
  }
  // Viparita Raja
  const vr: [number, string, string][] = [[6, "Harsha", "हर्ष योग"], [8, "Sarala", "सरल योग"], [12, "Vimala", "विमल योग"]];
  for (const [h, name, hindi] of vr) {
    const l = P(lordOfHouse(h)); if (DUSTHANA.includes(hFromAsc(l.sign)) && l.house !== 0)
      add({ id: `vipreet-${name}`, name: `${name} (Viparita Raja) Yoga`, hindi, category: "Raja", kind: "good", strength: "Moderate", reason: `Lord of house ${h} (${l.en}) sits in house ${l.house} (a dusthana).`, effect: "Gains that come out of difficulty, loss or competition." });
  }
  // Parivartana
  for (let i = 0; i < SEVEN.length; i++) for (let j = i + 1; j < SEVEN.length; j++) {
    const a = P(SEVEN[i]), b = P(SEVEN[j]);
    if (SIGN_LORD[a.sign] === b.en && SIGN_LORD[b.sign] === a.en) {
      const dus = DUSTHANA.includes(a.house) || DUSTHANA.includes(b.house);
      add({ id: `parivartana-${a.en}-${b.en}`, name: `Parivartana Yoga (${a.en} ⇄ ${b.en})`, hindi: "परिवर्तन योग", category: "Exchange", kind: dus ? "mixed" : "good", strength: "Moderate", reason: `${a.en} in ${a.signName} (house ${a.house}) and ${b.en} in ${b.signName} (house ${b.house}) exchange signs.`, effect: dus ? "Mixed: strengthens the houses involved but links them with a dusthana." : "The two houses support each other strongly." });
    }
  }
  // Moon-based: Sunapha / Anapha / Durudhara / Kemadruma
  const others = pl.filter((x) => !["Sun", "Moon", "Rahu", "Ketu"].includes(x.en));
  const in2 = others.filter((x) => fromMoon(x) === 2), in12 = others.filter((x) => fromMoon(x) === 12), with0 = others.filter((x) => x.sign === moon.sign);
  if (in2.length && in12.length) add({ id: "durudhara", name: "Durudhara Yoga", hindi: "दुरुधरा योग", category: "Chandra", kind: "good", strength: "Strong", reason: `Planets on both sides of the Moon (${[...in2, ...in12].map((x) => x.en).join(", ")}).`, effect: "Comforts, wealth and generosity." });
  else if (in2.length) add({ id: "sunapha", name: "Sunapha Yoga", hindi: "सुनफा योग", category: "Chandra", kind: "good", strength: "Moderate", reason: `${in2.map((x) => x.en).join(", ")} in the 2nd from the Moon.`, effect: "Self-earned wealth and good reputation." });
  else if (in12.length) add({ id: "anapha", name: "Anapha Yoga", hindi: "अनफा योग", category: "Chandra", kind: "good", strength: "Moderate", reason: `${in12.map((x) => x.en).join(", ")} in the 12th from the Moon.`, effect: "Good health, name and a comfortable life." });
  else if (!with0.length) {
    const rescued = others.some((x) => inK(hFromAsc(x.sign)) || inK(fromMoon(x))) || inK(hFromAsc(moon.sign));
    add({ id: "kemadruma", name: "Kemadruma Yoga", hindi: "केमद्रुम योग", category: "Chandra", kind: "bad", strength: rescued ? "Weak" : "Strong", reason: `No planet (apart from Sun/Rahu/Ketu) in the 2nd, 12th or with the Moon.${rescued ? " Cancelled in part: a planet or the Moon is in a kendra." : ""}`, effect: "Emotional isolation and unsteady finances unless cancelled." });
  }
  // Sun-based: Veshi / Voshi / Ubhayachari
  const sOther = others.filter((x) => x.en !== "Mercury" || true).filter((x) => x.en !== "Moon");
  const s2 = sOther.filter((x) => mod12(x.sign - sun.sign) + 1 === 2), s12 = sOther.filter((x) => mod12(x.sign - sun.sign) + 1 === 12);
  if (s2.length && s12.length) add({ id: "ubhayachari", name: "Ubhayachari Yoga", hindi: "उभयचरी योग", category: "Surya", kind: "good", strength: "Moderate", reason: `Planets on both sides of the Sun (${[...s2, ...s12].map((x) => x.en).join(", ")}).`, effect: "Balanced, respected, leader-like personality." });
  else if (s2.length) add({ id: "veshi", name: "Veshi Yoga", hindi: "वेशी योग", category: "Surya", kind: "good", strength: "Moderate", reason: `${s2.map((x) => x.en).join(", ")} in the 2nd from the Sun.`, effect: "Truthful, steady and fortunate." });
  else if (s12.length) add({ id: "voshi", name: "Voshi Yoga", hindi: "वोशी योग", category: "Surya", kind: "good", strength: "Moderate", reason: `${s12.map((x) => x.en).join(", ")} in the 12th from the Sun.`, effect: "Skilled, charitable and well-known." });

  // Adhi yoga
  const adhi = BENEFICS.filter((n) => [6, 7, 8].includes(fromMoon(P(n))));
  if (adhi.length >= 2) add({ id: "adhi", name: "Adhi Yoga", hindi: "अधि योग", category: "Chandra", kind: "good", strength: adhi.length === 3 ? "Strong" : "Moderate", reason: `${adhi.join(", ")} in the 6th/7th/8th from the Moon.`, effect: "Leadership, a strong team around you, victory over rivals." });
  // Amala
  const amala = pl.filter((x) => BENEFICS.includes(x.en) && (hFromAsc(x.sign) === 10 || fromMoon(x) === 10));
  if (amala.length) add({ id: "amala", name: "Amala Yoga", hindi: "अमल योग", category: "Other", kind: "good", strength: "Moderate", reason: `${amala.map((x) => x.en).join(", ")} in the 10th from Lagna or Moon.`, effect: "Spotless reputation and lasting good name." });
  // Saraswati
  { const ok = BENEFICS.every((n) => [1, 2, 4, 5, 7, 9, 10].includes(P(n).house)) && jup.dignity !== "Debilitated";
    if (ok) add({ id: "saraswati", name: "Saraswati Yoga", hindi: "सरस्वती योग", category: "Other", kind: "good", strength: "Strong", reason: "Jupiter, Venus and Mercury all occupy kendra/trikona/2nd houses, Jupiter not debilitated.", effect: "Learning, eloquence, arts and scholarship." }); }
  // Lakshmi
  { const l9 = P(lordOfHouse(9)), l1 = P(lordOfHouse(1));
    if ((l9.dignity === "Own" || l9.dignity === "Exalted") && (inK(l9.house) || TRIKONA.includes(l9.house)) && (inK(l1.house) || TRIKONA.includes(l1.house)) && l1.dignity !== "Debilitated")
      add({ id: "lakshmi", name: "Lakshmi Yoga", hindi: "लक्ष्मी योग", category: "Dhana", kind: "good", strength: "Strong", reason: `9th lord ${l9.en} is strong in house ${l9.house} and Lagna lord ${l1.en} is well placed.`, effect: "Wealth, comforts and good fortune." }); }
  // Kartari on Lagna
  { const h2 = pl.filter((x) => x.house === 2), h12 = pl.filter((x) => x.house === 12);
    if (h2.length && h12.length) {
      if (h2.every((x) => BENEFICS.includes(x.en)) && h12.every((x) => BENEFICS.includes(x.en))) add({ id: "shubha-kartari", name: "Shubha Kartari Yoga", hindi: "शुभ कर्तरी योग", category: "Other", kind: "good", strength: "Moderate", reason: "Benefics in both the 2nd and 12th house hem in the Lagna.", effect: "Protection, good health and steady progress." });
      if (h2.every((x) => MALEFICS.includes(x.en)) && h12.every((x) => MALEFICS.includes(x.en))) add({ id: "papa-kartari", name: "Papa Kartari Yoga", hindi: "पाप कर्तरी योग", category: "Other", kind: "bad", strength: "Moderate", reason: "Malefics in both the 2nd and 12th house hem in the Lagna.", effect: "Obstacles and pressure on health and confidence." });
    } }
  // Shakata
  if ([6, 8, 12].includes(fromMoon(jup)) && !inK(jup.house)) add({ id: "shakata", name: "Shakata Yoga", hindi: "शकट योग", category: "Chandra", kind: "bad", strength: "Moderate", reason: `Jupiter is in the ${fromMoon(jup)}th from the Moon and not in a kendra from Lagna.`, effect: "Ups and downs in fortune; steadies with age and effort." });

  return out;
}

/* ---------------- doshas ---------------- */

const KSY_TYPE = ["Anant", "Kulik", "Vasuki", "Shankhpal", "Padma", "Mahapadma", "Takshak", "Karkotak", "Shankhchud", "Ghatak", "Vishdhar", "Sheshnag"];
const GAND_MOOL = ["Ashwini", "Ashlesha", "Magha", "Jyeshtha", "Mula", "Revati"];

function findDoshas(pl: APlanet[], asc: number, yogs: Yog[], transit: TransitRow[]): Dosha[] {
  const P = (n: PlanetName) => pl.find((x) => x.en === n)!;
  const moon = P("Moon"), mars = P("Mars"), sat = P("Saturn"), rahu = P("Rahu"), ketu = P("Ketu"), sun = P("Sun"), jup = P("Jupiter"), ven = P("Venus");
  const out: Dosha[] = [];
  const orb = (a: APlanet, b: APlanet) => Math.abs(((a.lon - b.lon + 540) % 360) - 180) === 0 ? 0 : 180 - Math.abs(((a.lon - b.lon + 540) % 360) - 180);
  const sev = (n: number): Dosha["severity"] => (n <= 0 ? "None" : n === 1 ? "Low" : n === 2 ? "Medium" : "High");

  // Manglik
  { const set = [1, 4, 7, 8, 12];
    const hMoon = mod12(mars.sign - moon.sign) + 1, hVen = mod12(mars.sign - ven.sign) + 1;
    const hits: string[] = []; let score = 0;
    if (set.includes(mars.house)) { score++; hits.push(`house ${mars.house} from Lagna`); } else if (mars.house === 2) hits.push("house 2 from Lagna (mild, southern view)");
    if (set.includes(hMoon)) { score++; hits.push(`house ${hMoon} from Moon`); }
    if (set.includes(hVen)) { score++; hits.push(`house ${hVen} from Venus`); }
    const canc: string[] = [];
    if (hits.length) {
      if (mars.dignity === "Own" || mars.dignity === "Exalted") canc.push(`Mars is ${mars.dignity.toLowerCase()} in ${mars.signName}`);
      const special: Record<number, number> = { 1: 0, 4: 7, 7: 9, 8: 3, 12: 8 };
      if (special[mars.house] === mars.sign) canc.push(`Mars in ${mars.signName} in house ${mars.house} is a classical exception`);
      if (jup.sign === mars.sign || aspectsSign(jup, mars.sign)) canc.push("Jupiter conjoins or aspects Mars");
    }
    out.push({ id: "manglik", name: "Manglik (Mangal) Dosha", hindi: "मांगलिक दोष", present: hits.length > 0, severity: hits.length ? (canc.length ? "Low" : sev(score || 1)) : "None",
      reason: hits.length ? `Mars is in ${hits.join("; ")}.` : "Mars is not in 1/4/7/8/12 from Lagna, Moon or Venus.", cancellation: canc,
      remedies: ["Mangal shanti puja / Hanuman Chalisa on Tuesdays", "Kumbh vivah / Mangal-matched alliance (Manglik with Manglik)", "Red coral only after full chart review"] });
  }
  // Kaal Sarp
  { const grahas = pl.filter((x) => SEVEN.includes(x.en));
    const rel = grahas.map((g) => ((g.lon - rahu.lon) % 360 + 360) % 360);
    const fwd = rel.filter((r) => r < 180).length;
    const full = fwd === 7 || fwd === 0, partial = fwd === 6 || fwd === 1;
    out.push({ id: "kaalsarp", name: `Kaal Sarp Dosha${full ? ` — ${KSY_TYPE[rahu.house - 1]}` : ""}`, hindi: "काल सर्प दोष", present: full || partial, severity: full ? "High" : partial ? "Low" : "None",
      reason: full ? `All seven grahas lie on one side of the Rahu–Ketu axis (Rahu in house ${rahu.house}, ${fwd === 7 ? "Udit" : "Anudit"}).` : partial ? "Six of seven grahas lie on one side of the Rahu–Ketu axis (partial)." : "Grahas are spread on both sides of the Rahu–Ketu axis.",
      cancellation: full && (sun.sign === rahu.sign || moon.sign === rahu.sign) ? ["A luminary conjoins Rahu — effect is partly diluted"] : [],
      remedies: ["Kaal Sarp shanti puja (Trimbakeshwar / Ujjain)", "Rahu-Ketu mantra japa, Naag-Nagin pair offering", "Shiva abhishek on Mondays"] }); }
  // Pitra
  { let score = 0; const why: string[] = [];
    if (sun.sign === rahu.sign || sun.sign === ketu.sign) { score += 2; why.push("Sun conjoins Rahu/Ketu"); }
    if (rahu.house === 9 || ketu.house === 9) { score += 2; why.push("Rahu/Ketu in the 9th house"); }
    const l9 = P(SIGN_LORD[mod12(asc + 8)]);
    if (l9.sign === rahu.sign || l9.sign === ketu.sign) { score++; why.push(`9th lord ${l9.en} with Rahu/Ketu`); }
    if ([6, 8, 12].includes(l9.house)) { score++; why.push(`9th lord ${l9.en} in a dusthana`); }
    if (pl.some((x) => (x.en === "Sun" || x.en === "Moon") && x.house === 9 && x.sign === sat.sign)) { score++; why.push("Sun/Moon with Saturn in the 9th"); }
    out.push({ id: "pitra", name: "Pitra Dosha", hindi: "पितृ दोष", present: score >= 1, severity: score >= 4 ? "High" : score >= 2 ? "Medium" : score === 1 ? "Low" : "None",
      reason: why.length ? why.join("; ") + "." : "No affliction of the Sun or the 9th house by the nodes found.", cancellation: [],
      remedies: ["Pitra tarpan / Shraddha in Pitru Paksha", "Narayan Nagbali or Pind-daan at Gaya", "Feed Brahmins, crows and cows on Amavasya"] }); }
  // Guru Chandal
  out.push({ id: "gurucandal", name: "Guru Chandal Dosha", hindi: "गुरु चांडाल दोष", present: jup.sign === rahu.sign, severity: jup.sign === rahu.sign ? (orb(jup, rahu) <= 10 ? "High" : "Medium") : "None",
    reason: jup.sign === rahu.sign ? `Jupiter and Rahu together in ${jup.signName}, ${orb(jup, rahu).toFixed(1)}° apart.` : "Jupiter and Rahu are not together.", cancellation: jup.dignity === "Own" || jup.dignity === "Exalted" ? ["Jupiter is strong by sign"] : [],
    remedies: ["Guru mantra & Thursday fast", "Respect teachers / elders, donate yellow items", "Gemstone only after chart review"] });
  // Grahan
  { const lum = [sun, moon].filter((l) => l.sign === rahu.sign || l.sign === ketu.sign);
    const o = lum.length ? Math.min(...lum.map((l) => Math.min(orb(l, rahu), orb(l, ketu)))) : 99;
    out.push({ id: "grahan", name: lum.length ? `Grahan Dosha (${lum.map((l) => (l.en === "Sun" ? "Surya" : "Chandra")).join(" & ")})` : "Grahan Dosha", hindi: "ग्रहण दोष", present: lum.length > 0, severity: lum.length ? (o <= 10 ? "High" : "Medium") : "None",
      reason: lum.length ? `${lum.map((l) => l.en).join(" & ")} conjoin a node (${o.toFixed(1)}° orb).` : "Neither Sun nor Moon is with Rahu/Ketu.", cancellation: [],
      remedies: ["Surya / Chandra mantra japa", "Donate on eclipse days & Saturdays", "Rahu-Ketu shanti"] }); }
  // Shrapit, Vish, Angarak
  const pair = (id: string, name: string, hindi: string, a: APlanet, b: APlanet, effect: string, rem: string[]) => out.push({ id, name, hindi, present: a.sign === b.sign, severity: a.sign === b.sign ? (orb(a, b) <= 10 ? "High" : "Medium") : "None", reason: a.sign === b.sign ? `${a.en} and ${b.en} together in ${a.signName} (${orb(a, b).toFixed(1)}° apart). ${effect}` : `${a.en} and ${b.en} are not together.`, cancellation: [], remedies: rem });
  pair("shrapit", "Shrapit Dosha", "श्रापित दोष", sat, rahu, "Delays and recurring karmic obstacles.", ["Shani & Rahu mantra, Shiva puja", "Feed the needy on Saturdays"]);
  pair("vish", "Vish Dosha", "विष दोष", moon, sat, "Mental heaviness and delayed emotional peace.", ["Chandra mantra, Shiva abhishek with milk", "Serve the elderly on Saturdays"]);
  pair("angarak", "Angarak Dosha", "अंगारक दोष", mars, rahu, "Anger, impulsiveness, accidents.", ["Mangal mantra, Hanuman puja", "Donate red lentils on Tuesdays"]);
  // Kemadruma
  const kem = yogs.find((y) => y.id === "kemadruma");
  out.push({ id: "kemadruma", name: "Kemadruma Dosha", hindi: "केमद्रुम दोष", present: !!kem, severity: kem ? (kem.strength === "Weak" ? "Low" : "High") : "None", reason: kem ? kem.reason : "Moon has planetary support (Sunapha/Anapha/Durudhara or a companion).", cancellation: kem && kem.strength === "Weak" ? ["Kendra support cancels most of the effect"] : [], remedies: ["Chandra mantra, Monday fast", "Gauri-Shankar puja"] });
  // Gand Mool
  { const gm = GAND_MOOL.includes(moon.nakshatra);
    out.push({ id: "gandmool", name: "Gand Mool Dosha", hindi: "गंड मूल दोष", present: gm, severity: gm ? (["Jyeshtha", "Mula"].includes(moon.nakshatra) ? "High" : "Medium") : "None", reason: gm ? `Moon is in ${moon.nakshatra} (pada ${moon.pada}).` : `Moon is in ${moon.nakshatra}, not a Gand Mool nakshatra.`, cancellation: [], remedies: ["Mool shanti puja on the same nakshatra day", "27-Nakshatra / Navagraha havan"] }); }
  // Sade Sati / Dhaiya (running now)
  { const s = transit.find((t) => t.planet === "Saturn")!;
    const fm = s.fromMoon;
    const phase = fm === 12 ? "Sade Sati — rising (12th from Moon)" : fm === 1 ? "Sade Sati — peak (over the Moon)" : fm === 2 ? "Sade Sati — setting (2nd from Moon)" : fm === 4 ? "Dhaiya — Kantak Shani (4th from Moon)" : fm === 8 ? "Dhaiya — Ashtama Shani (8th from Moon)" : "";
    out.push({ id: "sadesati", name: "Shani Sade Sati / Dhaiya (now)", hindi: "साढ़ेसाती / ढैया", present: !!phase, severity: phase ? (fm === 1 || fm === 8 ? "High" : "Medium") : "None", reason: phase ? `Saturn is transiting ${SIGNS_EN[s.sign]}: ${phase}.` : `Saturn is transiting ${SIGNS_EN[s.sign]} (house ${fm} from Moon) — no Sade Sati or Dhaiya right now.`, cancellation: [], remedies: ["Shani mantra, Hanuman Chalisa on Saturdays", "Donate sesame/mustard oil & black cloth", "Serve workers, the elderly and the disabled"] }); }
  return out;
}

/* ---------------- main ---------------- */

export function computeAnalysis(b: BirthInput, rahu: RahuMode = "mean", now = new Date()): Analysis {
  const k = computeKundli({ day: b.day, month: b.month, year: b.year, hour: b.hour, min: b.min, lat: b.lat, lon: b.lon, tzone: b.tzone, rahuMode: rahu });
  const asc = k.asc_rashi;
  const planets: APlanet[] = k.planets.map((p) => {
    const en = HI_TO_EN[p.name];
    return {
      en, hi: PLANET_HI[en], abbr: p.abbr, color: p.color, lon: p.lon, sign: p.rashi, signName: SIGNS_EN[p.rashi],
      house: p.house, degree: fmtDeg(p.lon), retro: p.retro, nakshatra: p.nakshatra, nakshatraLord: p.nakshatra_lord ?? "",
      pada: Math.floor(((p.lon % (360 / 27)) / (360 / 108))) + 1, navamsa: vargaSign(p.lon, "D9"), dignity: dignityOf(en, p.rashi),
    };
  });

  const at = birthInstantUTC(b);
  const moon = planets.find((p) => p.en === "Moon")!;
  const dasha = computeFullDasha(moon.lon, at, now);
  const first = dasha[0];
  const leftYears = (first.end.getTime() - at.getTime()) / (365.25 * 24 * 3600 * 1000);
  const dashaBalance = { lord: first.lord, years: Math.floor(leftYears), months: Math.floor((leftYears % 1) * 12), days: Math.floor((((leftYears % 1) * 12) % 1) * 30) };

  // Transit "now" (planet positions are place-independent; IST is just a convenient clock)
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const tk = computeKundli({ day: ist.getUTCDate(), month: ist.getUTCMonth() + 1, year: ist.getUTCFullYear(), hour: ist.getUTCHours(), min: ist.getUTCMinutes(), lat: 28.6, lon: 77.2, tzone: 5.5, rahuMode: rahu });
  const trLon = {} as Record<AvPlanet, number>;
  for (const p of tk.planets) { const en = HI_TO_EN[p.name]; if ((AV_PLANETS as readonly string[]).includes(en)) trLon[en as AvPlanet] = p.lon; }

  const signs = {} as Record<AvPlanet, number>;
  for (const n of AV_PLANETS) signs[n] = planets.find((p) => p.en === n)!.sign;
  const inp = { signs, ascSign: asc };
  const av = computeAshtakvarga(inp);
  const transit = computeTransit(av, inp, moon.sign, trLon);

  const yogs = findYogs(planets, asc);
  const doshas = findDoshas(planets, asc, yogs, transit);
  return {
    ascSign: asc, ascName: SIGNS_EN[asc], ascDegree: fmtDeg(k.ascendant_lon), ascNavamsa: vargaSign(k.ascendant_lon, "D9"),
    moonSign: moon.sign, moonNakshatra: moon.nakshatra, moonPada: moon.pada,
    planets, yogs, doshas, dasha, dashaBalance, ashtakvarga: av, transit, transitAt: now.toISOString(),
  };
}
