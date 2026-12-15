/**
 * Local Vedic astrology engine — no external API, free forever.
 *
 * Uses `astronomy-engine` (MIT, pure JS) for accurate Sun/Moon/planet ecliptic
 * longitudes and rise/set times, then derives Panchang + Kundli using the
 * standard Lahiri ayanamsa (same sidereal system Prokerala / most Indian sites
 * use, ayanamsa #1). Runs entirely on the server — no credits, no rate limits.
 */
import * as A from "astronomy-engine";

import { calcSettingsFor } from "./calcSettings";
import { trueNodeTropOsculating } from "./node";
const DEG = Math.PI / 180;
const norm360 = (x: number) => ((x % 360) + 360) % 360;

/* ---------------- reference tables ---------------- */

export const RASHIS = [
  "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
  "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena",
];
const RASHI_LORD = [
  "Mangal", "Shukra", "Budh", "Chandra", "Surya", "Budh",
  "Shukra", "Mangal", "Guru", "Shani", "Shani", "Guru",
];
const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];
// Nakshatra lords repeat in the Vimshottari order (9), starting Ketu.
const NAK_LORD_CYCLE = ["Ketu", "Shukra", "Surya", "Chandra", "Mangal", "Rahu", "Guru", "Shani", "Budh"];
const TITHIS = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi",
  "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi",
  "Trayodashi", "Chaturdashi", "Purnima",
];
const YOGAS = [
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda",
  "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva",
  "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana",
  "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla",
  "Brahma", "Indra", "Vaidhriti",
];
const KARANA_MOVABLE = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"];
const KARANA_FIXED = ["Shakuni", "Chatushpada", "Naga", "Kimstughna"];

/* weekday-indexed (0=Sun..6=Sat) part number (1..8) of the day for each kaal */
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];
const YAMA_PART = [5, 4, 3, 2, 1, 7, 6];

/* ---------------- astronomy helpers ---------------- */

function julianCenturies(date: Date): number {
  return A.MakeTime(date).tt / 36525;
}

/** Lahiri (Chitrapaksha) ayanamsa (deg): 23.857092° at J2000 + general precession in longitude
 *  (5028.796195"/Julian century + 1.1054348"/cy²). Matches Swiss Ephemeris SIDM_LAHIRI to <0.00001° for 1900-2100. */
export function ayanamsa(date: Date): number {
  const T = A.MakeTime(date).tt / 36525;
  return 23.857092 + (5028.796195 * T + 1.1054348 * T * T) / 3600;
}

/** mean obliquity of the ecliptic (deg) */
function obliquity(date: Date): number {
  const T = julianCenturies(date);
  return 23.439291 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
}

/** tropical geocentric ecliptic longitude (deg) of a body at `date` */
function tropLon(body: A.Body, date: Date): number {
  if (body === A.Body.Sun) return norm360(A.SunPosition(date).elon);
  if (body === A.Body.Moon) return norm360(A.EclipticGeoMoon(date).lon);
  const v = A.GeoVector(body, date, true);
  return norm360(A.Ecliptic(v).elon);
}

/** mean lunar ascending node (Rahu), tropical longitude (deg) */
function meanRahuTropLon(date: Date): number {
  const T = julianCenturies(date);
  return norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T * T * T) / 450000);
}

export type RahuMode = "mean" | "true";

/** True (osculating) node — see lib/node.ts. Verified against Swiss Ephemeris TRUE_NODE in tests. */
function trueRahuTropLon(date: Date): number {
  return trueNodeTropOsculating(date);
}

/** Rahu tropical longitude for the chosen mode (default mean). */
function rahuTropLon(date: Date, mode: RahuMode = "mean"): number {
  return mode === "true" ? trueRahuTropLon(date) : meanRahuTropLon(date);
}

const sidereal = (tropical: number, date: Date) => norm360(tropical - ayanamsa(date));

/* ---------------- time formatting ---------------- */

function localHM(date: Date, tz: number): { h: number; m: number } {
  const d = new Date(date.getTime() + tz * 3600 * 1000);
  return { h: d.getUTCHours(), m: d.getUTCMinutes() };
}
function fmtTime(date: Date | null, tz: number): string {
  if (!date) return "—";
  const { h, m } = localHM(date, tz);
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}
const fmtRange = (a: Date, b: Date, tz: number) => `${fmtTime(a, tz)} - ${fmtTime(b, tz)}`;

/* ---------------- Panchang ---------------- */

export interface PanchangInput {
  day: number; month: number; year: number; hour?: number; min?: number;
  lat: number; lon: number; tzone?: number;
  /** Rahu node: "mean" (default) or "true". */
  rahuMode?: RahuMode;
}

/** Returns the shape Panchang.tsx's parsePanchang() already understands. */
export function computePanchang(p: PanchangInput) {
  const tz = p.tzone ?? 5.5;
  const obs = new A.Observer(p.lat, p.lon, 60);
  // Instant of local midnight, as UTC, to anchor the day's rise/set search.
  const startUTC = new Date(Date.UTC(p.year, p.month - 1, p.day, 0, 0, 0) - tz * 3600 * 1000);

  const sr = A.SearchRiseSet(A.Body.Sun, obs, +1, startUTC, 1.2);
  const sunriseDate = sr ? sr.date : new Date(startUTC.getTime() + 6 * 3600 * 1000);
  const ss = A.SearchRiseSet(A.Body.Sun, obs, -1, sunriseDate, 1.2);
  const sunsetDate = ss ? ss.date : new Date(sunriseDate.getTime() + 12 * 3600 * 1000);
  const mr = A.SearchRiseSet(A.Body.Moon, obs, +1, startUTC, 1.2);
  const ms = A.SearchRiseSet(A.Body.Moon, obs, -1, startUTC, 1.2);

  // Panchang elements at sunrise (standard).
  const at = sunriseDate;
  const sunT = tropLon(A.Body.Sun, at);
  const moonT = tropLon(A.Body.Moon, at);
  const sunS = sidereal(sunT, at);
  const moonS = sidereal(moonT, at);

  const tithiIdx = Math.floor(norm360(moonT - sunT) / 12); // 0..29
  const paksha = tithiIdx < 15 ? "Shukla" : "Krishna";
  const tithiName = tithiIdx === 29 ? "Amavasya" : `${paksha} ${TITHIS[tithiIdx % 15]}`;

  const nakIdx = Math.floor(moonS / (360 / 27)) % 27;
  const yogaIdx = Math.floor(norm360(sunS + moonS) / (360 / 27)) % 27;

  // Karana: 60 half-tithis across the lunar month.
  const half = Math.floor(norm360(moonT - sunT) / 6); // 0..59
  let karanaName: string;
  if (half === 0) karanaName = "Kimstughna";
  else if (half >= 57) karanaName = KARANA_FIXED[half - 57]; // 57,58,59 -> Shakuni,Chatushpada,Naga
  else karanaName = KARANA_MOVABLE[(half - 1) % 7];

  // Rahu / Gulika / Yamaganda / Abhijit from the daytime span.
  const wd = new Date(sunriseDate.getTime() + tz * 3600 * 1000).getUTCDay();
  const dayLen = sunsetDate.getTime() - sunriseDate.getTime();
  const part = dayLen / 8;
  const seg = (n1: number) => {
    const s = new Date(sunriseDate.getTime() + (n1 - 1) * part);
    return fmtRange(s, new Date(s.getTime() + part), tz);
  };
  const mu = dayLen / 15;
  const abhStart = new Date(sunriseDate.getTime() + 7 * mu);
  const abhijit = fmtRange(abhStart, new Date(abhStart.getTime() + mu), tz);

  return {
    tithi: { details: { tithi_name: tithiName } },
    nakshatra: { details: { nak_name: NAKSHATRAS[nakIdx] } },
    yog: { details: { yog_name: YOGAS[yogaIdx] } },
    karan: { details: { karan_name: karanaName } },
    sunrise: fmtTime(sunriseDate, tz),
    sunset: fmtTime(sunsetDate, tz),
    moonrise: fmtTime(mr ? mr.date : null, tz),
    moonset: fmtTime(ms ? ms.date : null, tz),
    rahukaal: seg(RAHU_PART[wd]),
    gulika: seg(GULIKA_PART[wd]),
    yamghanta: seg(YAMA_PART[wd]),
    abhijit_muhurta: abhijit,
  };
}

/* ---------------- Kundli ---------------- */

export interface KundliInput {
  day: number; month: number; year: number; hour?: number; min?: number;
  lat: number; lon: number; tzone?: number;
  /** Rahu node: "mean" (default) or "true". Ketu is always Rahu + 180°. */
  rahuMode?: RahuMode;
}

/** UTC instant of the given local birth date-time. */
function birthInstant(p: KundliInput): Date {
  const tz = p.tzone ?? 5.5;
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour ?? 12, p.min ?? 0, 0) - tz * 3600 * 1000);
}

/** sidereal ascendant longitude (deg) */
function ascendant(date: Date, lat: number, lon: number): number {
  const gstHours = A.SiderealTime(date); // Greenwich apparent sidereal time (hours)
  const ramc = norm360((gstHours + lon / 15) * 15); // local sidereal time in degrees
  const eps = obliquity(date) * DEG;
  const phi = lat * DEG;
  const t = ramc * DEG;
  let lambda = Math.atan2(Math.cos(t), -(Math.sin(t) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) / DEG;
  lambda = norm360(lambda);
  return sidereal(lambda, date);
}

/** Traditional planet colours (keyed by the Hindi name; readable on white). */
export const PLANET_COLORS: Record<string, string> = {
  "सूर्य": "#e2661a", // orange
  "चंद्र": "#5b6b8c", // silver-blue
  "मंगल": "#cc2222", // red
  "बुध": "#1a8f3c",  // green
  "गुरु": "#b8860b", // yellow/gold
  "शुक्र": "#c026a3", // magenta
  "शनि": "#1a2352",  // dark blue/black
  "राहु": "#555555", // smoky grey
  "केतु": "#7a4a1e", // brown
};

const PLANETS: { key: string; abbr: string; body?: A.Body; node?: "rahu" | "ketu" }[] = [
  { key: "सूर्य", abbr: "सू", body: A.Body.Sun },
  { key: "चंद्र", abbr: "चं", body: A.Body.Moon },
  { key: "मंगल", abbr: "मं", body: A.Body.Mars },
  { key: "बुध", abbr: "बु", body: A.Body.Mercury },
  { key: "गुरु", abbr: "गु", body: A.Body.Jupiter },
  { key: "शुक्र", abbr: "शु", body: A.Body.Venus },
  { key: "शनि", abbr: "श", body: A.Body.Saturn },
  { key: "राहु", abbr: "रा", node: "rahu" },
  { key: "केतु", abbr: "के", node: "ketu" },
];

function planetSiderealLon(p: { body?: A.Body; node?: "rahu" | "ketu" }, date: Date, mode: RahuMode = "mean"): number {
  // Ketu is derived from the SAME Rahu value, so it is exactly 180° opposite in either mode.
  if (p.node === "rahu") return sidereal(rahuTropLon(date, mode), date);
  if (p.node === "ketu") return sidereal(norm360(rahuTropLon(date, mode) + 180), date);
  return sidereal(tropLon(p.body!, date), date);
}

const nakLord = (nakIdx: number) => NAK_LORD_CYCLE[nakIdx % 9];

/** Check if a planet (by Body) is retrograde at a given date.
 *  Rahu/Ketu nodes are always retrograde. Sun/Moon never retrograde.
 *  For other planets: compare longitude change over 24h — if decreasing, retrograde. */
export function isPlanetRetrograde(body: A.Body | null, isNode: "rahu" | "ketu" | null, date: Date): boolean {
  if (isNode === "rahu" || isNode === "ketu") return true;
  if (!body) return false;
  if (body === A.Body.Sun || body === A.Body.Moon) return false;
  const lon1 = sidereal(tropLon(body, date), date);
  const date2 = new Date(date.getTime() + 24 * 3600 * 1000);
  const lon2 = sidereal(tropLon(body, date2), date2);
  // retrograde if longitude decreased (accounting for 0/360 wrap)
  const diff = norm360(lon2 - lon1 + 180) - 180;
  return diff < 0;
}

/* ---------------- Vimshottari Dasha ---------------- */
const DASHA_LORDS = ["केतु", "शुक्र", "सूर्य", "चंद्र", "मंगल", "राहु", "गुरु", "शनि", "बुध"];
const DASHA_YEARS: Record<string, number> = { "केतु": 7, "शुक्र": 20, "सूर्य": 6, "चंद्र": 10, "मंगल": 7, "राहु": 18, "गुरु": 16, "शनि": 19, "बुध": 17 };
const YEAR_MS = 365.25 * 24 * 3600 * 1000;

/** Running Mahadasha + Antardasha for `now`, from the Moon's sidereal longitude. */
function computeDasha(moonSid: number, birth: Date, now = new Date()) {
  const span = 360 / 27;
  const nak = Math.floor(moonSid / span) % 27;
  const startIdx = nak % 9;
  const fraction = (moonSid % span) / span; // portion of nakshatra already traversed at birth
  const yrs = (lord: string) => DASHA_YEARS[lord];

  const birthA = fraction * yrs(DASHA_LORDS[startIdx]); // absolute dasha-time at birth
  const nowA = birthA + (now.getTime() - birth.getTime()) / YEAR_MS;

  // walk mahadashas (absolute time from the true start of the first dasha)
  let a = 0, i = startIdx, len = yrs(DASHA_LORDS[i]);
  while (nowA >= a + len) { a += len; i = (i + 1) % 9; len = yrs(DASHA_LORDS[i]); }
  const mahaLord = DASHA_LORDS[i], mahaStart = a, mahaLen = len;
  const mahaEnd = new Date(birth.getTime() + (mahaStart + mahaLen - birthA) * YEAR_MS);

  // antardasha within the running mahadasha
  const into = nowA - mahaStart;
  let b = 0, j = i, al = (mahaLen * yrs(DASHA_LORDS[j])) / 120;
  while (into >= b + al) { b += al; j = (j + 1) % 9; al = (mahaLen * yrs(DASHA_LORDS[j])) / 120; }
  const antarLord = DASHA_LORDS[j];
  const antarEnd = new Date(birth.getTime() + (mahaStart + b + al - birthA) * YEAR_MS);

  const fmt = (d: Date) => d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  return {
    mahadasha: `${mahaLord} (till ${fmt(mahaEnd)})`,
    antardasha: `${antarLord} (till ${fmt(antarEnd)})`,
  };
}

/** Core kundli details (matches KundaliGenerator.tsx pick() keys) + planet list. */
export function computeKundli(p: KundliInput) {
  const at = birthInstant(p);
  const rahuMode: RahuMode = p.rahuMode === "true" ? "true" : "mean";
  const ascLon = ascendant(at, p.lat, p.lon);
  const ascRashi = Math.floor(ascLon / 30) % 12;

  const moonS = planetSiderealLon({ body: A.Body.Moon }, at);
  const moonRashi = Math.floor(moonS / 30) % 12;
  const moonNak = Math.floor(moonS / (360 / 27)) % 27;
  const moonPada = Math.floor((moonS % (360 / 27)) / (360 / 108)) + 1;

  const planets = PLANETS.map((pl) => {
    const lon = planetSiderealLon(pl, at, rahuMode);
    const rashi = Math.floor(lon / 30) % 12;
    const nak = Math.floor(lon / (360 / 27)) % 27;
    return {
      name: pl.key, abbr: pl.abbr, color: PLANET_COLORS[pl.key] || "#2a1b0e", lon, rashi,
      // वक्री (retrograde) at birth — Rahu/Ketu are always so, not tagged on the chart
      retro: pl.body ? isPlanetRetrograde(pl.body, null, at) : false,
      house: ((rashi - ascRashi + 12) % 12) + 1,
      sign: RASHIS[rashi], nakshatra: NAKSHATRAS[nak], nakshatra_lord: nakLord(nak),
    };
  });

  // ---- basic Dosha + Yog auto-detection (astrologer can edit) ----
  const byName = (n: string) => planets.find((p) => p.name === n);
  const doshas: string[] = [];
  // Manglik: Mars from lagna in 1,2,4,7,8,12
  const marsH = byName("मंगल")?.house ?? 0;
  if ([1, 2, 4, 7, 8, 12].includes(marsH)) doshas.push("मांगलिक दोष");
  // Kaal Sarp: all 7 grahas on one side of the Rahu–Ketu axis
  const rahuLon = planetSiderealLon({ node: "rahu" }, at, rahuMode);
  const grahas = ["सूर्य", "चंद्र", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"];
  const rel = grahas.map((g) => norm360((byName(g)?.lon ?? 0) - rahuLon));
  if (rel.every((r) => r < 180) || rel.every((r) => r >= 180)) doshas.push("काल सर्प दोष");
  const doshaStr = doshas.length ? doshas.join(", ") : "कोई प्रमुख दोष नहीं";

  // Yog
  const yogs: string[] = [];
  const jupRashi = byName("गुरु")?.rashi ?? 0;
  const jupFromMoon = ((jupRashi - moonRashi + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(jupFromMoon)) yogs.push("गजकेसरी योग");
  // Chandra-Mangal: Moon & Mars together
  if ((byName("चंद्र")?.rashi ?? -1) === (byName("मंगल")?.rashi ?? -2)) yogs.push("चंद्र-मंगल योग");
  const yogStr = yogs.length ? yogs.join(", ") : "—";

  return {
    ascendant: RASHIS[ascRashi],
    ascendant_lon: ascLon,
    asc_rashi: ascRashi,
    sign: RASHIS[moonRashi],
    nakshatra: NAKSHATRAS[moonNak],
    nakshatra_lord: nakLord(moonNak),
    sign_lord: RASHI_LORD[moonRashi],
    charan: moonPada,
    planets,
    dasha: computeDasha(moonS, at),
    doshaStr,
    yogStr,
    settings: calcSettingsFor(rahuMode),
  };
}

/* ---------------- North-Indian chart SVG ---------------- */

/** navamsa (D9) sign index for a sidereal longitude */
function navamsaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const nav = Math.floor((lon % 30) / (10 / 3)); // 0..8 (3°20' each)
  const mod = sign % 3;
  const start = mod === 0 ? sign : mod === 1 ? (sign + 8) % 12 : (sign + 4) % 12;
  return (start + nav) % 12;
}

/**
 * North-Indian (diamond) chart as an SVG data URI. `division` D1 uses each
 * planet's rashi; D9 uses its navamsa sign. House 1 (top diamond) = ascendant.
 */
export function chartSvgDataUri(k: ReturnType<typeof computeKundli>, division: "D1" | "D9", color = "#c8902c", retroNames?: Set<string>): string {
  const ascSign = division === "D1" ? k.asc_rashi : navamsaSign(k.ascendant_lon);
  // planets grouped by house
  const byHouse: Record<number, { label: string; color: string; retro?: boolean }[]> = {};
  for (const pl of k.planets) {
    const sign = division === "D1" ? pl.rashi : navamsaSign(pl.lon);
    const house = ((sign - ascSign + 12) % 12) + 1;
    // planet (Hindi) + its degree-in-sign, e.g. "श 12°"
    const deg = division === "D1" ? ` ${Math.floor(((pl.lon % 30) + 30) % 30)}°` : "";
    (byHouse[house] ||= []).push({ label: `${pl.abbr}${deg}`, color: (pl as { color?: string }).color || "#2a1b0e", retro: retroNames ? retroNames.has(pl.name) : !!(pl as { retro?: boolean }).retro });
  }

  const S = 400;
  // centres for the 12 houses of a North-Indian chart (house1 top-centre, anticlockwise)
  const c: Record<number, [number, number]> = {
    1: [200, 90], 2: [100, 40], 3: [40, 100], 4: [100, 200], 5: [40, 300],
    6: [100, 360], 7: [200, 310], 8: [300, 360], 9: [360, 300], 10: [300, 200],
    11: [360, 100], 12: [300, 40],
  };
  const lines = [
    `M0 0 H${S} V${S} H0 Z`,
    `M0 0 L${S / 2} ${S / 2} L0 ${S} M${S} 0 L${S / 2} ${S / 2} L${S} ${S}`,
    `M${S / 2} 0 L0 ${S / 2} L${S / 2} ${S} L${S} ${S / 2} Z`,
  ];
  let inner = "";
  for (let h = 1; h <= 12; h++) {
    const [x, y] = c[h];
    // House box shows the RASHI number occupying that house (not the fixed
    // house index) — house 1 always shows the Lagna's own rashi number, and
    // the rest follow in order. e.g. Lagna(rashi)=5 -> 5,6,7,8,9,10,11,12,1,2,3,4
    const rashiNum = ((ascSign + (h - 1)) % 12) + 1;
    inner += `<text x="${x}" y="${y - 12}" font-size="12" fill="${color}" opacity="0.65" text-anchor="middle">${rashiNum}</text>`;
    const ps = byHouse[h] || [];
    ps.forEach((p, n) => {
      inner += `<text x="${x - 7}" y="${y + 6 + n * 17}" font-size="16" font-weight="bold" fill="${p.color}" text-anchor="middle">${p.label}${p.retro ? `<tspan font-size="8" font-weight="bold" dy="-7">वक्री</tspan>` : ""}</text>`;
    });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
    <rect width="${S}" height="${S}" fill="none"/>
    <g fill="none" stroke="${color}" stroke-width="1.5">${lines.map((d) => `<path d="${d}"/>`).join("")}</g>
    ${inner}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* ================================================================
 * DIVISIONAL CHART SUPPORT — D2 through D10
 * Each returns the sign index (0-11) for a given sidereal longitude.
 * ================================================================ */

/** D2 Hora: odd signs → 0 (Simha), even signs → 3 (Karka) for first 15°;
 *  reversed for second half. Standard Parashari method. */
function horaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const half = lon % 30 >= 15 ? 1 : 0;
  const isOdd = sign % 2 === 0; // 0-indexed: 0=Aries(odd), 1=Taurus(even)…
  // First half of odd sign → Simha(4), second → Karka(3); first of even → Karka, second → Simha
  if (isOdd) return half === 0 ? 4 : 3;
  return half === 0 ? 3 : 4;
}

/** D3 Drekkana: three 10° sections per sign → 3 signs per rashi */
function drekkanaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 10); // 0,1,2
  return (sign + part * 4) % 12;
}

/** D4 Chaturthamsha: four 7°30' per sign */
function chaturthamshaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 7.5); // 0-3
  return (sign + part * 3) % 12;
}

/** D5 Panchamamsha: five 6° per sign, starting from sign itself */
function panchamamshaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 6); // 0-4
  return (sign * 5 + part) % 12;
}

/** D6 Shashthamsha: six 5° per sign */
function shashthamshaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 5); // 0-5
  return (sign + part * 2) % 12;
}

/** D7 Saptamamsha: seven 4°17'8.57" per sign */
function saptamamshaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / (30 / 7)); // 0-6
  const isOdd = sign % 2 === 0;
  return isOdd ? (sign + part) % 12 : (sign + 6 + part) % 12;
}

/** D8 Ashtamamsha: eight 3°45' per sign */
function ashtamamshaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 3.75); // 0-7
  return (sign + part) % 12;
}

/** D10 Dasamsha: ten 3° per sign */
function dasamshaSign(lon: number): number {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 3); // 0-9
  const isOdd = sign % 2 === 0;
  return isOdd ? (sign + part) % 12 : (sign + 9 + part) % 12;
}

export type DivisionCode = "D1" | "D2" | "D3" | "D4" | "D5" | "D6" | "D7" | "D8" | "D9" | "D10" | "Gochar";

/** Map a sidereal longitude to its divisional sign index for the given division */
export function divisionalSign(lon: number, div: DivisionCode): number {
  switch (div) {
    case "D1":  return Math.floor(lon / 30) % 12;
    case "D2":  return horaSign(lon);
    case "D3":  return drekkanaSign(lon);
    case "D4":  return chaturthamshaSign(lon);
    case "D5":  return panchamamshaSign(lon);
    case "D6":  return shashthamshaSign(lon);
    case "D7":  return saptamamshaSign(lon);
    case "D8":  return ashtamamshaSign(lon);
    case "D9":  return navamsaSign(lon);
    case "D10": return dasamshaSign(lon);
    default:    return Math.floor(lon / 30) % 12;
  }
}

/**
 * Extended version of chartSvgDataUri supporting all divisional charts.
 * For "Gochar", pass the gocharKundali separately.
 */
export function divisionalChartSvgDataUri(
  k: ReturnType<typeof computeKundli>,
  division: DivisionCode,
  color = "#c8902c",
): string {
  if (division === "Gochar") return chartSvgDataUri(k, "D1", color);
  // Ascendant sign for this division
  const ascSign = division === "D1"
    ? k.asc_rashi
    : divisionalSign(k.ascendant_lon, division);
  const byHouse: Record<number, { label: string; color: string }[]> = {};
  for (const pl of k.planets) {
    const sign = divisionalSign(pl.lon, division);
    const house = ((sign - ascSign + 12) % 12) + 1;
    const deg = division === "D1" ? ` ${Math.floor(((pl.lon % 30) + 30) % 30)}°` : "";
    (byHouse[house] ||= []).push({ label: `${pl.abbr}${deg}`, color: (pl as { color?: string }).color || "#2a1b0e" });
  }

  const S = 400;
  const c: Record<number, [number, number]> = {
    1: [200, 90], 2: [100, 40], 3: [40, 100], 4: [100, 200], 5: [40, 300],
    6: [100, 360], 7: [200, 310], 8: [300, 360], 9: [360, 300], 10: [300, 200],
    11: [360, 100], 12: [300, 40],
  };
  const lines = [
    `M0 0 H${S} V${S} H0 Z`,
    `M0 0 L${S / 2} ${S / 2} L0 ${S} M${S} 0 L${S / 2} ${S / 2} L${S} ${S}`,
    `M${S / 2} 0 L0 ${S / 2} L${S / 2} ${S} L${S} ${S / 2} Z`,
  ];
  let inner = "";
  for (let h = 1; h <= 12; h++) {
    const [x, y] = c[h];
    const rashiNum = ((ascSign + (h - 1)) % 12) + 1;
    inner += `<text x="${x}" y="${y - 12}" font-size="12" fill="${color}" opacity="0.65" text-anchor="middle">${rashiNum}</text>`;
    const ps = byHouse[h] || [];
    ps.forEach((p, n) => {
      inner += `<text x="${x - 7}" y="${y + 6 + n * 17}" font-size="16" font-weight="bold" fill="${p.color}" text-anchor="middle">${p.label}</text>`;
    });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
    <rect width="${S}" height="${S}" fill="none"/>
    <g fill="none" stroke="${color}" stroke-width="1.5">${lines.map((d) => `<path d="${d}"/>`).join("")}</g>
    ${inner}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* ================================================================
 * FULL VIMSHOTTARI DASHA TIMELINE
 * Returns past, present and future Mahadashas with nested
 * Antardashas and Pratyantardashas.
 * ================================================================ */

export interface PratyantarDasha {
  lord: string;
  start: Date;
  end: Date;
  isCurrent: boolean;
}

export interface AntarDasha {
  lord: string;
  start: Date;
  end: Date;
  isCurrent: boolean;
  pratyantars: PratyantarDasha[];
}

export interface MahaDasha {
  lord: string;
  start: Date;
  end: Date;
  status: "past" | "current" | "future";
  antars: AntarDasha[];
}

/**
 * Compute the full 120-year Vimshottari Dasha tree with start/end dates for
 * every Mahadasha → Antardasha → Pratyantardasha.
 */
export function computeFullDasha(moonSid: number, birth: Date, now = new Date()): MahaDasha[] {
  const span = 360 / 27;
  const nak = Math.floor(moonSid / span) % 27;
  const startIdx = nak % 9;
  const fraction = (moonSid % span) / span;

  const yrs = (lord: string) => DASHA_YEARS[lord];

  // Absolute elapsed years at birth within the first Mahadasha
  const birthOffset = fraction * yrs(DASHA_LORDS[startIdx]);
  // The "zero-point" of the dasha clock: when the very first lord's period began
  const zeroMs = birth.getTime() - birthOffset * YEAR_MS;

  const result: MahaDasha[] = [];

  let mahaStartMs = zeroMs;
  for (let mi = 0; mi < 9; mi++) {
    const mahaLord = DASHA_LORDS[(startIdx + mi) % 9];
    const mahaYrs = yrs(mahaLord);
    const mahaEndMs = mahaStartMs + mahaYrs * YEAR_MS;
    const mahaStart = new Date(mahaStartMs);
    const mahaEnd = new Date(mahaEndMs);

    const status: "past" | "current" | "future" =
      now >= mahaEnd ? "past" : now < mahaStart ? "future" : "current";

    // Antardashas within this Mahadasha
    const antars: AntarDasha[] = [];
    let antarStartMs = mahaStartMs;
    for (let ai = 0; ai < 9; ai++) {
      const antarLord = DASHA_LORDS[(startIdx + mi + ai) % 9];
      const antarYrs = (mahaYrs * yrs(antarLord)) / 120;
      const antarEndMs = antarStartMs + antarYrs * YEAR_MS;
      const antarStart = new Date(antarStartMs);
      const antarEnd = new Date(antarEndMs);
      const antarCurrent = now >= antarStart && now < antarEnd;

      // Pratyantardashas within this Antardasha
      const pratyantars: PratyantarDasha[] = [];
      let pratStartMs = antarStartMs;
      for (let pi = 0; pi < 9; pi++) {
        const pratLord = DASHA_LORDS[(startIdx + mi + ai + pi) % 9];
        const pratYrs = (antarYrs * yrs(pratLord)) / 120;
        const pratEndMs = pratStartMs + pratYrs * YEAR_MS;
        pratyantars.push({
          lord: pratLord,
          start: new Date(pratStartMs),
          end: new Date(pratEndMs),
          isCurrent: now >= new Date(pratStartMs) && now < new Date(pratEndMs),
        });
        pratStartMs = pratEndMs;
      }

      antars.push({ lord: antarLord, start: antarStart, end: antarEnd, isCurrent: antarCurrent, pratyantars });
      antarStartMs = antarEndMs;
    }

    result.push({ lord: mahaLord, start: mahaStart, end: mahaEnd, status, antars });
    mahaStartMs = mahaEndMs;
  }

  return result;
}
