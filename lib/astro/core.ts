/**
 * Shared astronomy core for the advanced modules (Chalit, KP, Lal Kitab).
 *
 * Deliberately standalone: it does NOT touch or re-export anything from
 * lib/vedic.ts (whose exports must stay intact). It only reads RASHIS from there.
 * Everything here is pure + synchronous so it can be unit-tested with the
 * kp-reference-tests.json fixture.
 */
import * as A from "astronomy-engine";
import { trueNodeTropOsculating } from "../node";
import { RASHIS } from "../vedic";

const DEG = Math.PI / 180;
export const norm360 = (x: number) => ((x % 360) + 360) % 360;

export { RASHIS };

/* ---------------- tables ---------------- */

export const PLANET_NAMES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;
export type PlanetName = (typeof PLANET_NAMES)[number];

export const PLANET_HI: Record<PlanetName, string> = {
  Sun: "सूर्य", Moon: "चंद्र", Mars: "मंगल", Mercury: "बुध", Jupiter: "गुरु",
  Venus: "शुक्र", Saturn: "शनि", Rahu: "राहु", Ketu: "केतु",
};
export const PLANET_ABBR: Record<PlanetName, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};
/** Hindi key used by lib/vedic.ts planets -> English name. */
export const HI_TO_EN: Record<string, PlanetName> = Object.fromEntries(
  (Object.keys(PLANET_HI) as PlanetName[]).map((k) => [PLANET_HI[k], k]),
);

export const SIGN_LORD: PlanetName[] = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
];
export const SIGNS_EN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

/** Vimshottari order + years (starts at Ketu). */
export const DASHA_ORDER: PlanetName[] = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
export const DASHA_YEARS: Record<string, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
const NAK_SPAN = 360 / 27;

/* ---------------- time ---------------- */

export interface BirthInput {
  year: number; month: number; day: number; hour: number; min: number;
  lat: number; lon: number; tzone: number;
}

export function birthInstantUTC(p: BirthInput): Date {
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.min, 0) - p.tzone * 3600 * 1000);
}
export const dateToJD = (d: Date) => d.getTime() / 86400000 + 2440587.5;
export const jdToDate = (jd: number) => new Date((jd - 2440587.5) * 86400000);
const centuries = (date: Date) => (dateToJD(date) - 2451545.0) / 36525;

/* ---------------- ayanamsa ---------------- */

/** Mean-of-date general precession in longitude (degrees) since J2000. */
function precessionDeg(T: number): number {
  return (5028.796195 * T + 1.1054348 * T * T) / 3600;
}

/**
 * Krishnamurti (KP) ayanamsa, degrees. Constant fitted to the Swiss-Ephemeris
 * reference vectors in kp-reference-tests.json (max deviation ≈ 0.006°).
 */
export const KP_AYANAMSA_J2000 = 23.7598;
export function kpAyanamsa(date: Date): number {
  return KP_AYANAMSA_J2000 + precessionDeg(centuries(date));
}

/**
 * The exact ayanamsa that lib/vedic.ts uses for the existing Lagna Kundli
 * (kept in sync by a unit test) — so Chalit charts line up with it.
 */
export function vedicLahiriAyanamsa(date: Date): number {
  return 23.857092 + precessionDeg(centuries(date)); // identical to ayanamsa() in lib/vedic.ts
}

export type AyanamsaKind = "lahiri" | "kp";
export const ayanamsaOf = (kind: AyanamsaKind, date: Date) => (kind === "kp" ? kpAyanamsa(date) : vedicLahiriAyanamsa(date));

/* ---------------- planets ---------------- */

function tropLon(body: A.Body, date: Date): number {
  if (body === A.Body.Sun) return norm360(A.SunPosition(date).elon);
  if (body === A.Body.Moon) return norm360(A.EclipticGeoMoon(date).lon);
  const v = A.GeoVector(body, date, true);
  return norm360(A.Ecliptic(v).elon);
}

export function meanNodeTrop(date: Date): number {
  const T = centuries(date);
  return norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T * T * T) / 450000);
}

/** True (osculating) node — shared with lib/vedic.ts; see lib/node.ts. */
export const trueNodeTrop = trueNodeTropOsculating;

export type RahuMode = "mean" | "true";
const BODY: Record<string, A.Body> = {
  Sun: A.Body.Sun, Moon: A.Body.Moon, Mars: A.Body.Mars, Mercury: A.Body.Mercury,
  Jupiter: A.Body.Jupiter, Venus: A.Body.Venus, Saturn: A.Body.Saturn,
};

function tropOf(name: PlanetName, date: Date, rahu: RahuMode): number {
  if (name === "Rahu") return rahu === "true" ? trueNodeTrop(date) : meanNodeTrop(date);
  if (name === "Ketu") return norm360((rahu === "true" ? trueNodeTrop(date) : meanNodeTrop(date)) + 180);
  return tropLon(BODY[name], date);
}

export interface RawPlanet { name: PlanetName; lon: number; retro: boolean }

/** Sidereal longitudes (0..360) of all nine grahas. Ketu is always Rahu + 180°. */
export function siderealPlanets(date: Date, ayan: AyanamsaKind, rahu: RahuMode): RawPlanet[] {
  const a = ayanamsaOf(ayan, date);
  const next = new Date(date.getTime() + 24 * 3600 * 1000);
  return PLANET_NAMES.map((name) => {
    const lon = norm360(tropOf(name, date, rahu) - a);
    let retro = false;
    if (name === "Rahu" || name === "Ketu") retro = rahu === "mean";
    else if (name !== "Sun" && name !== "Moon") {
      const d = norm360(tropOf(name, next, rahu) - tropOf(name, date, rahu) + 180) - 180;
      retro = d < 0;
    }
    return { name, lon, retro };
  });
}

/* ---------------- ascendant, MC, houses ---------------- */

function meanObliquityDeg(date: Date): number {
  const T = centuries(date);
  return 23.439291 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
}

/** RAMC (local sidereal time) in degrees. */
export function ramcDeg(date: Date, lonDeg: number): number {
  return norm360((A.SiderealTime(date) + lonDeg / 15) * 15);
}

/** tropical Ascendant & MC (deg) */
export function tropicalAscMc(date: Date, lat: number, lon: number): { asc: number; mc: number; ramc: number; eps: number } {
  const ramc = ramcDeg(date, lon);
  const eps = meanObliquityDeg(date);
  const e = eps * DEG, phi = lat * DEG, t = ramc * DEG;
  const asc = norm360((Math.atan2(Math.cos(t), -(Math.sin(t) * Math.cos(e) + Math.tan(phi) * Math.sin(e))) / DEG));
  const mc = norm360(Math.atan2(Math.sin(t), Math.cos(t) * Math.cos(e)) / DEG);
  return { asc, mc, ramc, eps };
}

/** Placidus intermediate cusp (tropical) for house 11, 12, 2 or 3 by semi-arc iteration. */
function placidusIntermediate(ramc: number, eps: number, lat: number, house: 11 | 12 | 2 | 3): number {
  const e = eps * DEG, phi = lat * DEG;
  const frac = { 11: 1 / 3, 12: 2 / 3, 2: 2 / 3, 3: 1 / 3 }[house];
  const offset = { 11: 30, 12: 60, 2: 120, 3: 150 }[house];
  let ra = ramc + offset;
  let lam = 0;
  for (let i = 0; i < 60; i++) {
    const r = ra * DEG;
    lam = Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(e));
    const dec = Math.asin(Math.sin(e) * Math.sin(lam));
    const cosH = Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(dec)));
    const H = Math.acos(cosH) / DEG; // diurnal semi-arc
    const N = 180 - H;               // nocturnal semi-arc
    const next = house === 11 || house === 12 ? ramc + frac * H : ramc + 180 - frac * N;
    if (Math.abs(next - ra) < 1e-9) { ra = next; break; }
    ra = next;
  }
  const r = ra * DEG;
  return norm360(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(e)) / DEG);
}

/** 12 Placidus cusps (tropical), index 0 = house 1. */
export function placidusCuspsTropical(date: Date, lat: number, lon: number): { cusps: number[]; asc: number; mc: number } {
  const { asc, mc, ramc, eps } = tropicalAscMc(date, lat, lon);
  const c = new Array<number>(12);
  c[0] = asc; c[9] = mc; c[6] = norm360(asc + 180); c[3] = norm360(mc + 180);
  c[10] = placidusIntermediate(ramc, eps, lat, 11);
  c[11] = placidusIntermediate(ramc, eps, lat, 12);
  c[1] = placidusIntermediate(ramc, eps, lat, 2);
  c[2] = placidusIntermediate(ramc, eps, lat, 3);
  c[4] = norm360(c[10] + 180); c[5] = norm360(c[11] + 180);
  c[7] = norm360(c[1] + 180); c[8] = norm360(c[2] + 180);
  return { cusps: c, asc, mc };
}

/** index (0..11) of the house containing `lon`, given ascending-order cusp starts (circular). */
export function houseIndexFromStarts(lon: number, starts: number[]): number {
  for (let i = 0; i < 12; i++) {
    const a = starts[i], b = starts[(i + 1) % 12];
    const span = norm360(b - a);
    if (norm360(lon - a) < span) return i;
  }
  return 0;
}

/* ---------------- KP lords ---------------- */

export interface Lords { sign: PlanetName; star: PlanetName; sub: PlanetName; subSub: PlanetName }

/** Sign / Star / Sub / Sub-Sub lords for a sidereal longitude (Vimshottari proportional split). */
export function lordsOf(lonIn: number): Lords {
  const lon = norm360(lonIn);
  const nak = Math.min(26, Math.floor(lon / NAK_SPAN));
  const pos = lon - nak * NAK_SPAN;
  const starIdx = nak % 9;

  let acc = 0, subIdx = starIdx, subLen = 0, subPos = 0;
  for (let k = 0; k < 9; k++) {
    const idx = (starIdx + k) % 9;
    const len = (NAK_SPAN * DASHA_YEARS[DASHA_ORDER[idx]]) / 120;
    if (pos < acc + len || k === 8) { subIdx = idx; subLen = len; subPos = pos - acc; break; }
    acc += len;
  }
  let acc2 = 0, ssIdx = subIdx;
  for (let k = 0; k < 9; k++) {
    const idx = (subIdx + k) % 9;
    const len = (subLen * DASHA_YEARS[DASHA_ORDER[idx]]) / 120;
    if (subPos < acc2 + len || k === 8) { ssIdx = idx; break; }
    acc2 += len;
  }
  return {
    sign: SIGN_LORD[Math.floor(lon / 30) % 12],
    star: DASHA_ORDER[starIdx],
    sub: DASHA_ORDER[subIdx],
    subSub: DASHA_ORDER[ssIdx],
  };
}

/** true if `lon` is within `eps` degrees of a sub (level=2) or sub-sub (level=3) boundary. */
export function nearBoundary(lon: number, eps: number, level: 2 | 3): boolean {
  const a = lordsOf(lon - eps), b = lordsOf(lon + eps);
  if (a.sign !== b.sign || a.star !== b.star) return true;
  if (a.sub !== b.sub) return true;
  return level === 3 ? a.subSub !== b.subSub : false;
}

export function degMinSec(lon: number): string {
  const d = norm360(lon) % 30;
  const deg = Math.floor(d);
  const m = (d - deg) * 60;
  const min = Math.floor(m);
  const sec = Math.floor((m - min) * 60);
  return `${deg}°${String(min).padStart(2, "0")}'${String(sec).padStart(2, "0")}"`;
}

export const nakshatraOf = (lon: number) => NAKSHATRAS[Math.min(26, Math.floor(norm360(lon) / NAK_SPAN))];
export const signIndexOf = (lon: number) => Math.floor(norm360(lon) / 30) % 12;

/** Local weekday (0=Sun) for the Vedic/KP day, which starts at sunrise. */
export function vedicWeekday(date: Date, lat: number, lon: number, tz: number): number {
  const localMid = new Date(Date.UTC(...(ymd(date, tz)), 0, 0, 0) - tz * 3600 * 1000);
  const obs = new A.Observer(lat, lon, 60);
  const sr = A.SearchRiseSet(A.Body.Sun, obs, +1, localMid, 1.2);
  const wd = new Date(date.getTime() + tz * 3600 * 1000).getUTCDay();
  if (sr && date.getTime() < sr.date.getTime()) return (wd + 6) % 7;
  return wd;
}
function ymd(date: Date, tz: number): [number, number, number] {
  const d = new Date(date.getTime() + tz * 3600 * 1000);
  return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()];
}
export const WEEKDAY_LORD: PlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
