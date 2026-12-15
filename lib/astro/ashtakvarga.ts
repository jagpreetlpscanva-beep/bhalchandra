/**
 * Ashtakvarga (Parashari / BPHS) — Bhinnashtakvarga, Sarvashtakvarga, Prastara,
 * Trikona + Ekadhipatya Shodhana, Rashi / Graha / Shodhya Pinda, and transit (Gochar) with Kakshya.
 *
 * Pure functions: they take sidereal signs (0 = Aries … 11 = Pisces), never touch the network or the clock.
 */

export const AV_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const;
export type AvPlanet = (typeof AV_PLANETS)[number];
export const AV_REFS = [...AV_PLANETS, "Lagna"] as const;
export type AvRef = (typeof AV_REFS)[number];

/**
 * BPHS benefic-point tables. TABLE[target][reference] = houses (counted from the reference's sign)
 * in which `reference` gives a bindu to `target`. Reference order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Lagna.
 */
const TABLE: Record<AvPlanet, number[][]> = {
  Sun: [
    [1, 2, 4, 7, 8, 9, 10, 11], [3, 6, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [3, 5, 6, 9, 10, 11, 12],
    [5, 6, 9, 11], [6, 7, 12], [1, 2, 4, 7, 8, 9, 10, 11], [3, 4, 6, 10, 11, 12],
  ],
  Moon: [
    [3, 6, 7, 8, 10, 11], [1, 3, 6, 7, 10, 11], [2, 3, 5, 6, 9, 10, 11], [1, 3, 4, 5, 7, 8, 10, 11],
    [1, 4, 7, 8, 10, 11, 12], [3, 4, 5, 7, 9, 10, 11], [3, 5, 6, 11], [3, 6, 10, 11],
  ],
  Mars: [
    [3, 5, 6, 10, 11], [3, 6, 11], [1, 2, 4, 7, 8, 10, 11], [3, 5, 6, 11],
    [6, 10, 11, 12], [6, 8, 11, 12], [1, 4, 7, 8, 9, 10, 11], [1, 3, 6, 10, 11],
  ],
  Mercury: [
    [5, 6, 9, 11, 12], [2, 4, 6, 8, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 3, 5, 6, 9, 10, 11, 12],
    [6, 8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 2, 4, 6, 8, 10, 11],
  ],
  Jupiter: [
    [1, 2, 3, 4, 7, 8, 9, 10, 11], [2, 5, 7, 9, 11], [1, 2, 4, 7, 8, 10, 11], [1, 2, 4, 5, 6, 9, 10, 11],
    [1, 2, 3, 4, 7, 8, 10, 11], [2, 5, 6, 9, 10, 11], [3, 5, 6, 12], [1, 2, 4, 5, 6, 7, 9, 10, 11],
  ],
  Venus: [
    [8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11, 12], [3, 5, 6, 9, 11, 12], [3, 5, 6, 9, 11],
    [5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 10, 11], [3, 4, 5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 11],
  ],
  Saturn: [
    [1, 2, 4, 7, 8, 10, 11], [3, 6, 11], [3, 5, 6, 10, 11, 12], [6, 8, 9, 10, 11, 12],
    [5, 6, 11, 12], [6, 11, 12], [3, 5, 6, 11], [1, 3, 4, 6, 10, 11],
  ],
};

/** Total bindus each Bhinnashtakvarga must have (classical check). */
export const BAV_TOTALS: Record<AvPlanet, number> = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };
export const SAV_TOTAL = 337;

/** Rashi multipliers (Aries … Pisces) and Graha multipliers for the Pindas. */
const RASHI_MULT = [7, 10, 8, 4, 10, 6, 7, 8, 9, 5, 11, 12];
const GRAHA_MULT: Record<AvPlanet, number> = { Sun: 5, Moon: 5, Mars: 8, Mercury: 5, Jupiter: 10, Venus: 7, Saturn: 5 };

/** Sign pairs owned by one planet (Sun & Moon own a single sign, so they have no Ekadhipatya pair). */
const EKADHIPATYA: [number, number][] = [[0, 7], [2, 5], [8, 11], [1, 6], [9, 10]];
/** Trikona groups: fire, earth, air, water. */
const TRIKONA: [number, number, number][] = [[0, 4, 8], [1, 5, 9], [2, 6, 10], [3, 7, 11]];

/** Kakshya lords inside a sign, 3°45' each, in order. */
export const KAKSHYA_ORDER: AvRef[] = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Lagna"];

export interface AvInput {
  /** sidereal sign index (0..11) of Sun..Saturn, keyed by English name */
  signs: Record<AvPlanet, number>;
  ascSign: number;
}

export interface BavResult {
  planet: AvPlanet;
  /** bindus per sign (Aries..Pisces) */
  bindus: number[];
  total: number;
  /** prastara[ref] = 12 zeros/ones: did this reference give a bindu in each sign */
  prastara: Record<AvRef, number[]>;
  /** after Trikona Shodhana */
  trikona: number[];
  /** after Ekadhipatya Shodhana (final "shuddha" numbers) */
  shodhita: number[];
  rashiPinda: number;
  grahaPinda: number;
  shodhyaPinda: number;
}

export interface AvResult {
  bav: Record<AvPlanet, BavResult>;
  /** Sarvashtakvarga per sign (Aries..Pisces) */
  sav: number[];
  savTotal: number;
  /** SAV re-arranged by house from Lagna (house 1..12) */
  savByHouse: number[];
  /** SAV after both shodhanas (sum of the seven shodhita charts) */
  savShodhita: number[];
}

const refSignOf = (inp: AvInput, ref: AvRef): number => (ref === "Lagna" ? inp.ascSign : inp.signs[ref]);

/** Bhinnashtakvarga of one planet. */
function bavOf(planet: AvPlanet, inp: AvInput): { bindus: number[]; prastara: Record<AvRef, number[]> } {
  const prastara = {} as Record<AvRef, number[]>;
  const bindus = new Array<number>(12).fill(0);
  AV_REFS.forEach((ref, ri) => {
    const rs = refSignOf(inp, ref);
    const row = new Array<number>(12).fill(0);
    for (const h of TABLE[planet][ri]) row[(rs + h - 1) % 12] = 1;
    prastara[ref] = row;
    row.forEach((v, s) => { bindus[s] += v; });
  });
  return { bindus, prastara };
}

/** Trikona Shodhana: in each trikona subtract the smallest value from all three, unless one of them is 0. */
export function trikonaShodhana(v: number[]): number[] {
  const out = v.slice();
  for (const g of TRIKONA) {
    const vals = g.map((s) => v[s]);
    if (vals.some((x) => x === 0)) continue;
    const m = Math.min(...vals);
    g.forEach((s) => { out[s] = v[s] - m; });
  }
  return out;
}

/**
 * Ekadhipatya Shodhana (applied to the Trikona-reduced numbers; Raman convention):
 *  - both signs occupied → no change
 *  - both empty → equal: both 0; unequal: the larger is cut down to the smaller
 *  - one occupied, one empty → the empty sign loses the occupied sign's value (never below 0)
 */
export function ekadhipatyaShodhana(v: number[], occupied: boolean[]): number[] {
  const out = v.slice();
  for (const [a, b] of EKADHIPATYA) {
    const oa = occupied[a], ob = occupied[b];
    if (oa && ob) continue;
    if (!oa && !ob) {
      if (v[a] === v[b]) { out[a] = 0; out[b] = 0; }
      else if (v[a] > v[b]) out[a] = v[b];
      else out[b] = v[a];
      continue;
    }
    const [occ, emp] = oa ? [a, b] : [b, a];
    out[emp] = Math.max(0, v[emp] - v[occ]);
  }
  return out;
}

export function computeAshtakvarga(inp: AvInput): AvResult {
  const occupied = new Array<boolean>(12).fill(false);
  AV_PLANETS.forEach((p) => { occupied[inp.signs[p]] = true; });

  const bav = {} as Record<AvPlanet, BavResult>;
  const sav = new Array<number>(12).fill(0);
  const savShodhita = new Array<number>(12).fill(0);

  for (const planet of AV_PLANETS) {
    const { bindus, prastara } = bavOf(planet, inp);
    const trikona = trikonaShodhana(bindus);
    const shodhita = ekadhipatyaShodhana(trikona, occupied);
    const rashiPinda = shodhita.reduce((a, v, s) => a + v * RASHI_MULT[s], 0);
    const grahaPinda = AV_PLANETS.reduce((a, p) => a + shodhita[inp.signs[p]] * GRAHA_MULT[p], 0);
    bav[planet] = { planet, bindus, total: bindus.reduce((a, b) => a + b, 0), prastara, trikona, shodhita, rashiPinda, grahaPinda, shodhyaPinda: rashiPinda + grahaPinda };
    bindus.forEach((v, s) => { sav[s] += v; });
    shodhita.forEach((v, s) => { savShodhita[s] += v; });
  }
  return {
    bav, sav, savTotal: sav.reduce((a, b) => a + b, 0),
    savByHouse: Array.from({ length: 12 }, (_, h) => sav[(inp.ascSign + h) % 12]),
    savShodhita,
  };
}

/* ---------------- transit (Gochar) with Kakshya ---------------- */

export interface TransitRow {
  planet: AvPlanet;
  sign: number;
  degInSign: number;
  /** house counted from natal Moon / natal Lagna */
  fromMoon: number;
  fromLagna: number;
  /** BAV bindus of this planet in the transit sign */
  bindus: number;
  /** SAV of the transit sign */
  sav: number;
  kakshyaLord: AvRef;
  /** does the kakshya lord give a bindu to the transiting planet in this sign? */
  kakshyaBindu: boolean;
  verdict: "Strong" | "Average" | "Weak";
}

export function kakshyaLordOf(degInSign: number): AvRef {
  return KAKSHYA_ORDER[Math.min(7, Math.floor(degInSign / 3.75))];
}

/** Transit table for the seven grahas given their current sidereal longitudes. */
export function computeTransit(av: AvResult, inp: AvInput, moonSign: number, transit: Record<AvPlanet, number>): TransitRow[] {
  return AV_PLANETS.map((planet) => {
    const lon = ((transit[planet] % 360) + 360) % 360;
    const sign = Math.floor(lon / 30) % 12;
    const degInSign = lon - sign * 30;
    const kLord = kakshyaLordOf(degInSign);
    const refIdx = AV_REFS.indexOf(kLord);
    const rs = refSignOf(inp, kLord);
    const house = ((sign - rs + 12) % 12) + 1;
    const bindus = av.bav[planet].bindus[sign];
    return {
      planet, sign, degInSign,
      fromMoon: ((sign - moonSign + 12) % 12) + 1,
      fromLagna: ((sign - inp.ascSign + 12) % 12) + 1,
      bindus, sav: av.sav[sign],
      kakshyaLord: kLord,
      kakshyaBindu: TABLE[planet][refIdx].includes(house),
      verdict: bindus >= 5 ? "Strong" : bindus >= 4 ? "Average" : "Weak",
    };
  });
}
