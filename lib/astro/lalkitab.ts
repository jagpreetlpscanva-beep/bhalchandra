import { computeKundli } from "../vedic";
import { HI_TO_EN, PLANET_HI, degMinSec, type BirthInput, type PlanetName } from "./core";
import type { LkAgeRow, LkRule } from "./defaults";

export interface VarshphalPlanet {
  name: PlanetName; hi: string; abbr: string; color: string;
  sign: string; degree: string; nakshatra: string; retro: boolean;
  natalHouse: number; annualHouse: number;
}
export interface VarshphalResult {
  age: number;
  period: { from: string; to: string };
  mapping: { found: boolean; status: "draft" | "approved" | null; lagnaHouse: number | null; source: string };
  usable: boolean;
  reason: string;
  natalLagna: string;
  planets: VarshphalPlanet[];           // natalHouse always filled; annualHouse = 0 when not usable
  annualHouses: PlanetName[][] | null;  // index 0 = annual house 1
  natalHouses: PlanetName[][];
  rules: { rule: LkRule; planet: PlanetName; annualHouse: number }[];
}

/** annual house of a natal-house planet given which natal house leads the year */
export const annualHouseOf = (natalHouse: number, lagnaHouse: number) => ((natalHouse - lagnaHouse + 12) % 12) + 1;

const iso = (y: number, m: number, d: number) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function computeVarshphal(p: BirthInput, age: number, ageMap: LkAgeRow[], rules: LkRule[], includeDraft = false): VarshphalResult {
  const k = computeKundli({ day: p.day, month: p.month, year: p.year, hour: p.hour, min: p.min, lat: p.lat, lon: p.lon, tzone: p.tzone });
  const row = ageMap.find((r) => r.age === age) ?? null;
  const usable = !!row && (row.status === "approved" || includeDraft);
  const reason = !row
    ? `No age→house mapping exists for age ${age}. Add and approve it in Admin → Lal Kitab Age Map.`
    : !usable
      ? `The mapping for age ${age} is still a draft. Approve it in Admin, or tick “Include draft rows”.`
      : row.status === "draft" ? "Showing DRAFT mapping — not verified." : "";

  const planets: VarshphalPlanet[] = k.planets.map((pl) => {
    const en = HI_TO_EN[pl.name];
    return {
      name: en, hi: PLANET_HI[en], abbr: en.slice(0, 2), color: pl.color, sign: pl.sign, degree: degMinSec(pl.lon), nakshatra: pl.nakshatra, retro: pl.retro,
      natalHouse: pl.house, annualHouse: usable ? annualHouseOf(pl.house, row!.lagnaHouse) : 0,
    };
  });
  const natalHouses: PlanetName[][] = Array.from({ length: 12 }, () => []);
  planets.forEach((x) => natalHouses[x.natalHouse - 1].push(x.name));
  let annualHouses: PlanetName[][] | null = null;
  if (usable) {
    annualHouses = Array.from({ length: 12 }, () => []);
    planets.forEach((x) => annualHouses![x.annualHouse - 1].push(x.name));
  }
  const matched = usable
    ? planets.flatMap((pl) =>
        rules
          .filter((r) => r.enabled && (r.status === "approved" || includeDraft) && (r.planet === "Any" || r.planet === pl.name) && (r.house === 0 || r.house === pl.annualHouse))
          .map((rule) => ({ rule, planet: pl.name, annualHouse: pl.annualHouse })),
      )
    : [];
  return {
    age,
    period: { from: iso(p.year + age - 1, p.month, p.day), to: iso(p.year + age, p.month, p.day) },
    mapping: { found: !!row, status: row?.status ?? null, lagnaHouse: row?.lagnaHouse ?? null, source: row?.source ?? "" },
    usable, reason, natalLagna: k.ascendant, planets, annualHouses, natalHouses, rules: matched,
  };
}
