import {
  PLANET_NAMES, PLANET_HI, PLANET_ABBR, SIGNS_EN, WEEKDAY_LORD, birthInstantUTC, degMinSec, houseIndexFromStarts, kpAyanamsa,
  lordsOf, nakshatraOf, norm360, placidusCuspsTropical, signIndexOf, siderealPlanets, vedicWeekday, tropicalAscMc,
  type BirthInput, type Lords, type PlanetName, type RahuMode,
} from "./core";
import type { KpEventRule } from "./defaults";

export interface KpCusp { house: number; lon: number; sign: string; signIdx: number; degree: string; nakshatra: string; lords: Lords }
export interface KpPlanet {
  name: PlanetName; hi: string; abbr: string; lon: number; retro: boolean; house: number;
  sign: string; signIdx: number; degree: string; nakshatra: string; lords: Lords;
}
export interface KpChart {
  ayanamsaName: "Krishnamurti"; houseSystem: "Placidus"; rahuMode: RahuMode;
  ayanamsa: number; ascendant: number; mc: number; cusps: KpCusp[]; planets: KpPlanet[];
}

export function computeKpChart(p: BirthInput, rahu: RahuMode = "mean"): KpChart {
  const at = birthInstantUTC(p);
  const ay = kpAyanamsa(at);
  const trop = placidusCuspsTropical(at, p.lat, p.lon);
  const cuspLons = trop.cusps.map((c) => norm360(c - ay));
  const cusps: KpCusp[] = cuspLons.map((lon, i) => ({
    house: i + 1, lon, signIdx: signIndexOf(lon), sign: SIGNS_EN[signIndexOf(lon)], degree: degMinSec(lon),
    nakshatra: nakshatraOf(lon), lords: lordsOf(lon),
  }));
  const planets: KpPlanet[] = siderealPlanets(at, "kp", rahu).map((r) => ({
    name: r.name, hi: PLANET_HI[r.name], abbr: PLANET_ABBR[r.name], lon: r.lon, retro: r.retro,
    house: houseIndexFromStarts(r.lon, cuspLons) + 1,
    signIdx: signIndexOf(r.lon), sign: SIGNS_EN[signIndexOf(r.lon)], degree: degMinSec(r.lon),
    nakshatra: nakshatraOf(r.lon), lords: lordsOf(r.lon),
  }));
  return { ayanamsaName: "Krishnamurti", houseSystem: "Placidus", rahuMode: rahu, ayanamsa: ay, ascendant: cuspLons[0], mc: cuspLons[9], cusps, planets };
}

/* ---------------- significators ---------------- */

export interface HouseSignificators { house: number; owner: PlanetName; occupants: PlanetName[]; A: PlanetName[]; B: PlanetName[]; C: PlanetName[]; D: PlanetName[] }

const uniq = <T,>(a: T[]) => [...new Set(a)];
const ordered = (a: PlanetName[]) => PLANET_NAMES.filter((n) => a.includes(n));

/** Houses owned by a planet = houses whose cusp falls in a sign that planet rules (Rahu/Ketu own none). */
export function housesOwned(chart: KpChart, planet: PlanetName): number[] {
  return chart.cusps.filter((c) => c.lords.sign === planet).map((c) => c.house);
}
export function housesOccupied(chart: KpChart, planet: PlanetName): number[] {
  const pl = chart.planets.find((x) => x.name === planet);
  return pl ? [pl.house] : [];
}

/**
 * Four-level KP significators per house:
 *  A – planets in the star of an occupant of the house
 *  B – occupants of the house
 *  C – planets in the star of the house's owner (cusp sign lord)
 *  D – the owner of the house
 */
export function houseSignificators(chart: KpChart): HouseSignificators[] {
  return chart.cusps.map((c) => {
    const occupants = chart.planets.filter((p) => p.house === c.house).map((p) => p.name);
    const owner = c.lords.sign;
    const A = chart.planets.filter((p) => occupants.includes(p.lords.star)).map((p) => p.name);
    const C = chart.planets.filter((p) => p.lords.star === owner).map((p) => p.name);
    return { house: c.house, owner, occupants: ordered(occupants), A: ordered(uniq(A)), B: ordered(occupants), C: ordered(uniq(C)), D: [owner] };
  });
}

export interface PlanetSignification {
  planet: PlanetName;
  /** houses by strength level: 1 occupied by star lord, 2 occupied by planet, 3 owned by star lord, 4 owned by planet */
  levels: [number[], number[], number[], number[]];
  all: number[];
  /** best (lowest) level at which each house is signified */
  best: Record<number, 1 | 2 | 3 | 4>;
}

export function planetSignifications(chart: KpChart): PlanetSignification[] {
  return chart.planets.map((p) => {
    const L1 = housesOccupied(chart, p.lords.star);
    const L2 = housesOccupied(chart, p.name);
    const L3 = housesOwned(chart, p.lords.star);
    const L4 = housesOwned(chart, p.name);
    const best: Record<number, 1 | 2 | 3 | 4> = {};
    ([L1, L2, L3, L4] as number[][]).forEach((hs, i) => hs.forEach((h) => { if (!best[h]) best[h] = (i + 1) as 1 | 2 | 3 | 4; }));
    return { planet: p.name, levels: [L1, L2, L3, L4], all: Object.keys(best).map(Number).sort((a, b) => a - b), best };
  });
}

/* ---------------- ruling planets ---------------- */

export interface RulingPlanets {
  at: string;
  items: { role: string; planet: PlanetName }[];
  /** unique planets, strongest (most repeated) first */
  ranked: { planet: PlanetName; count: number }[];
}

/** Ruling planets for a moment/place: day lord, Lagna (sign/star/sub) lords, Moon (sign/star/sub) lords. */
export function rulingPlanets(at: Date, lat: number, lon: number, tz: number, rahu: RahuMode = "mean"): RulingPlanets {
  const ay = kpAyanamsa(at);
  const asc = norm360(tropicalAscMc(at, lat, lon).asc - ay);
  const moon = siderealPlanets(at, "kp", rahu).find((p) => p.name === "Moon")!;
  const L = lordsOf(asc), M = lordsOf(moon.lon);
  const day = WEEKDAY_LORD[vedicWeekday(at, lat, lon, tz)];
  const items = [
    { role: "Day lord", planet: day },
    { role: "Lagna sign lord", planet: L.sign }, { role: "Lagna star lord", planet: L.star }, { role: "Lagna sub lord", planet: L.sub },
    { role: "Moon sign lord", planet: M.sign }, { role: "Moon star lord", planet: M.star }, { role: "Moon sub lord", planet: M.sub },
  ];
  const counts = new Map<PlanetName, number>();
  items.forEach((i) => counts.set(i.planet, (counts.get(i.planet) ?? 0) + 1));
  const ranked = [...counts.entries()].map(([planet, count]) => ({ planet, count })).sort((a, b) => b.count - a.count || PLANET_NAMES.indexOf(a.planet) - PLANET_NAMES.indexOf(b.planet));
  return { at: at.toISOString(), items, ranked };
}

/* ---------------- event prediction ---------------- */

export interface SignifiedHouse { house: number; level: number; kind: "positive" | "negative" | "neutral" | "other" }
export interface PlanetEventRow {
  planet: PlanetName;
  signified: SignifiedHouse[];
  positiveHits: number[]; negativeHits: number[]; neutralHits: number[];
  score: number;
}
export interface EventResult {
  id: string; name: string; primaryHouse: number; subLord: PlanetName; notes: string;
  /** Sub lord's signified houses (used for verdict) */
  signified: SignifiedHouse[];
  positiveHits: number[]; negativeHits: number[]; neutralHits: number[];
  score: number;
  verdict: "Favourable" | "Unfavourable" | "Mixed" | "Inconclusive";
  /** All planets' signification rows for detailed analysis */
  allPlanets: PlanetEventRow[];
}

/**
 * KP promise test: the sub lord of the event's primary cusp must signify the
 * event's positive houses. Each hit is weighted by how strongly the sub lord
 * signifies it (level 1–4, weights editable in admin). net score > 0 favourable,
 * < 0 unfavourable, 0 with hits mixed, no hits inconclusive.
 * Also returns per-planet breakdown rows for all planets.
 */
export function evaluateEvents(chart: KpChart, events: KpEventRule[], weights: [number, number, number, number] = [4, 3, 2, 1]): EventResult[] {
  const sig = planetSignifications(chart);

  const planetRow = (ps: PlanetSignification, e: KpEventRule): PlanetEventRow => {
    const signified: SignifiedHouse[] = ps.all.map((house) => ({
      house, level: ps.best[house],
      kind: (e.positive.includes(house) ? "positive" : e.negative.includes(house) ? "negative" : e.neutral.includes(house) ? "neutral" : "other") as SignifiedHouse["kind"],
    }));
    const pos = signified.filter((s) => s.kind === "positive");
    const neg = signified.filter((s) => s.kind === "negative");
    const neu = signified.filter((s) => s.kind === "neutral");
    const score = pos.reduce((a, s) => a + weights[s.level - 1], 0) - neg.reduce((a, s) => a + weights[s.level - 1], 0);
    return { planet: ps.planet, signified, positiveHits: pos.map((s) => s.house), negativeHits: neg.map((s) => s.house), neutralHits: neu.map((s) => s.house), score };
  };

  return events.filter((e) => e.enabled).map((e) => {
    const sub = chart.cusps[e.primaryHouse - 1].lords.sub;
    const ps = sig.find((s) => s.planet === sub)!;
    const { signified, positiveHits, negativeHits, neutralHits, score } = planetRow(ps, e);
    const verdict = score > 0 ? "Favourable" : score < 0 ? "Unfavourable" : positiveHits.length + negativeHits.length > 0 ? "Mixed" : "Inconclusive";
    const allPlanets = sig.map((s) => planetRow(s, e));
    return {
      id: e.id, name: e.name, primaryHouse: e.primaryHouse, subLord: sub, notes: e.notes, signified,
      positiveHits, negativeHits, neutralHits, score, verdict, allPlanets,
    };
  });
}
