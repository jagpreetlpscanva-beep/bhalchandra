import { computeKundli } from "../vedic";
import {
  birthInstantUTC, houseIndexFromStarts, norm360, tropicalAscMc, vedicLahiriAyanamsa,
  HI_TO_EN, PLANET_ABBR, degMinSec, type BirthInput, type PlanetName,
} from "./core";
import type { ChalitSystem, EqualHouseMode } from "./defaults";

export interface ChalitHouse { house: number; start: number; madhya: number; end: number; signIdx: number }
export interface ChalitPlanet {
  name: string;            // as used by the existing Lagna Kundli (Hindi)
  en: PlanetName;
  abbr: string;
  color: string;
  retro: boolean;
  /** unchanged from the Lagna Kundli: */
  lon: number; degree: string; rashiIdx: number; sign: string; nakshatra: string;
  lagnaHouse: number;
  chalitHouse: number;
  changed: boolean;
}
export interface ChalitResult {
  system: ChalitSystem;
  equalHouseMode: EqualHouseMode;
  ayanamsa: "Lahiri (same as existing Lagna Kundli)";
  ascendant: number; ascRashi: number; mc: number;
  houses: ChalitHouse[];
  planets: ChalitPlanet[];
  changedCount: number;
}

const mid = (a: number, b: number) => norm360(a + norm360(b - a) / 2);

/** Bhava madhya (house centres) via Sripati: arcs Asc→IC, IC→Desc, Desc→MC, MC→Asc each trisected. */
export function sripatiMadhya(asc: number, mc: number): number[] {
  const ic = norm360(mc + 180), desc = norm360(asc + 180);
  const q = (from: number, to: number) => norm360(to - from) / 3;
  const a = q(mc, asc), b = q(asc, ic), c = q(ic, desc), d = q(desc, mc);
  const m = new Array<number>(12);
  m[9] = mc; m[10] = norm360(mc + a); m[11] = norm360(mc + 2 * a);
  m[0] = asc; m[1] = norm360(asc + b); m[2] = norm360(asc + 2 * b);
  m[3] = ic; m[4] = norm360(ic + c); m[5] = norm360(ic + 2 * c);
  m[6] = desc; m[7] = norm360(desc + d); m[8] = norm360(desc + 2 * d);
  return m;
}

/** House boundaries (index i = start of house i+1) and centres for the chosen system. */
export function chalitHouses(asc: number, mc: number, system: ChalitSystem, equalMode: EqualHouseMode = "madhya"): { starts: number[]; madhya: number[] } {
  if (system === "equal") {
    const off = equalMode === "madhya" ? 15 : 0;
    const starts = Array.from({ length: 12 }, (_, i) => norm360(asc - off + 30 * i));
    return { starts, madhya: starts.map((s) => norm360(s + 15)) };
  }
  const madhya = sripatiMadhya(asc, mc);
  const starts = madhya.map((m, i) => mid(madhya[(i + 11) % 12], m));
  return { starts, madhya };
}

export function computeChalit(p: BirthInput, system: ChalitSystem = "sripati", equalMode: EqualHouseMode = "madhya"): ChalitResult {
  const k = computeKundli({ day: p.day, month: p.month, year: p.year, hour: p.hour, min: p.min, lat: p.lat, lon: p.lon, tzone: p.tzone });
  const at = birthInstantUTC(p);
  const asc = k.ascendant_lon;
  // MC uses the same ayanamsa as the existing Lagna Kundli so both charts agree.
  const mc = norm360(tropicalAscMc(at, p.lat, p.lon).mc - vedicLahiriAyanamsa(at));
  const { starts, madhya } = chalitHouses(asc, mc, system, equalMode);

  const houses: ChalitHouse[] = starts.map((s, i) => ({
    house: i + 1, start: s, madhya: madhya[i], end: starts[(i + 1) % 12], signIdx: Math.floor(madhya[i] / 30) % 12,
  }));
  const planets: ChalitPlanet[] = k.planets.map((pl) => {
    const chalitHouse = houseIndexFromStarts(pl.lon, starts) + 1;
    const en = HI_TO_EN[pl.name];
    return {
      name: pl.name, en, abbr: PLANET_ABBR[en], color: pl.color, retro: pl.retro,
      lon: pl.lon, degree: degMinSec(pl.lon), rashiIdx: pl.rashi, sign: pl.sign, nakshatra: pl.nakshatra,
      lagnaHouse: pl.house, chalitHouse, changed: chalitHouse !== pl.house,
    };
  });
  return {
    system, equalHouseMode: equalMode, ayanamsa: "Lahiri (same as existing Lagna Kundli)",
    ascendant: asc, ascRashi: k.asc_rashi, mc, houses, planets, changedCount: planets.filter((x) => x.changed).length,
  };
}
