/** Parashari Shodashavarga sign mapping. Input is an absolute sidereal longitude in degrees. */
export const SHODASHAVARGA = ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"] as const;
export type VargaCode = typeof SHODASHAVARGA[number];
export const VARGA_NAMES: Record<VargaCode, string> = {
  D1: "Rashi", D2: "Hora", D3: "Drekkana", D4: "Chaturthamsha", D7: "Saptamsha", D9: "Navamsha", D10: "Dashamsha", D12: "Dwadashamsha",
  D16: "Shodashamsha", D20: "Vimshamsha", D24: "Chaturvimshamsha", D27: "Saptavimshamsha", D30: "Trimshamsha", D40: "Khavedamsha", D45: "Akshavedamsha", D60: "Shashtiamsha",
};
const EPS = 1e-9;
const mod12 = (n: number) => ((n % 12) + 12) % 12;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const starts = (sign: number, movable: number, fixed: number, dual: number) => sign % 3 === 0 ? movable : sign % 3 === 1 ? fixed : dual;
const elementStart = (sign: number) => [0, 3, 6, 9][sign % 4]; // fire, earth, air, water

export function vargaSign(longitude: number, division: VargaCode): number {
  if (!Number.isFinite(longitude)) throw new RangeError("Longitude must be finite");
  const lon = mod(longitude, 360);
  const sign = Math.floor(lon / 30);
  const deg = lon - sign * 30;
  // Division index within the sign for n equal parts. EPS snaps values that sit on a boundary only
  // because of binary floating-point error (e.g. 30/7 * 3) onto the correct side (~3.6 micro-arcsec).
  const parts = (n: number) => Math.min(Math.floor((deg * n) / 30 + EPS), n - 1);
  const part = (width: number) => parts(Math.round(30 / width));
  switch (division) {
    case "D1": return sign;
    case "D2": { const second = deg + EPS >= 15; return sign % 2 === 0 ? (second ? 3 : 4) : (second ? 4 : 3); }
    case "D3": return mod12(sign + part(10) * 4);
    case "D4": return mod12(sign + part(7.5) * 3);
    case "D7": { const p = part(30 / 7); return mod12((sign % 2 === 0 ? sign : sign + 6) + p); }
    case "D9": return mod(Math.floor((lon * 108) / 360 + EPS), 12);
    case "D10": { const p = part(3); return mod12((sign % 2 === 0 ? sign : sign + 8) + p); }
    case "D12": return mod12(sign + part(2.5));
    case "D16": return mod12(starts(sign, 0, 4, 8) + part(30 / 16));
    case "D20": return mod12(starts(sign, 0, 8, 4) + part(1.5));
    case "D24": return mod12((sign % 2 === 0 ? 4 : 3) + part(1.25));
    case "D27": return mod12(elementStart(sign) + part(30 / 27));
    case "D30": {
      const odd = sign % 2 === 0;
      const d = deg + EPS; // boundaries are integer degrees; snap float noise
      const bounds = odd
        ? [{ end: 5, dest: 0 }, { end: 10, dest: 10 }, { end: 18, dest: 8 }, { end: 25, dest: 2 }, { end: 30, dest: 6 }]
        : [{ end: 5, dest: 1 }, { end: 12, dest: 5 }, { end: 20, dest: 11 }, { end: 25, dest: 9 }, { end: 30, dest: 7 }];
      return bounds.find(x => d < x.end)!.dest;
    }
    case "D40": return mod12((sign % 2 === 0 ? 0 : 6) + part(0.75));
    case "D45": return mod12(starts(sign, 0, 4, 8) + part(30 / 45));
    case "D60": return mod12(sign + Math.floor(deg * 2 + EPS));
  }
}

export function vargaLongitude(longitude: number, division: VargaCode): number {
  const lon = mod(longitude, 360);
  const sign = Math.floor(lon / 30), deg = lon - sign * 30;
  const widths: Record<VargaCode, number> = { D1: 30, D2: 15, D3: 10, D4: 7.5, D7: 30 / 7, D9: 30 / 9, D10: 3, D12: 2.5, D16: 30 / 16, D20: 1.5, D24: 1.25, D27: 30 / 27, D30: 5, D40: .75, D45: 30 / 45, D60: .5 };
  let within: number;
  if (division === "D30") {
    // Unequal parts (BPHS): odd signs 5/5/8/7/5, even signs 5/7/8/5/5 — scale the position inside its own part to 0-30.
    const parts = sign % 2 === 0 ? [5, 5, 8, 7, 5] : [5, 7, 8, 5, 5];
    let start = 0, w = parts[parts.length - 1];
    for (let i = 0; i < parts.length; i++) { if (deg < start + parts[i] - EPS || i === parts.length - 1) { w = parts[i]; break; } start += parts[i]; }
    within = Math.min(29.999999, Math.max(0, (deg - start) / w * 30));
  } else {
    const width = widths[division];
    within = (deg % width) / width * 30;
  }
  return vargaSign(lon, division) * 30 + within;
}
