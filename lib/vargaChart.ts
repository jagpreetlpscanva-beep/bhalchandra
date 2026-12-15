import { SHODASHAVARGA, VARGA_NAMES, vargaSign, vargaLongitude, type VargaCode } from "./varga";

/** Pure data builder for divisional-chart display. Uses only already-calculated longitudes — no interpretation text. */
export interface KPlanetIn { name: string; abbr: string; color?: string; lon: number }
export interface KundaliIn { ascendant_lon: number; planets: KPlanetIn[] }
export interface VargaPlanetRow { name: string; abbr: string; color: string; sign: number; house: number; degree: string; nakshatra: string }
export interface VargaChartData { code: VargaCode; title: string; ascSign: number; asc: { degree: string; nakshatra: string }; planets: VargaPlanetRow[]; houses: { house: number; sign: number; planets: VargaPlanetRow[] }[] }

export const NAK_27 = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra",
  "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];
export const VARGA_HI: Record<VargaCode, string> = {
  D1: "राशि", D2: "होरा", D3: "द्रेष्काण", D4: "चतुर्थांश", D7: "सप्तांश", D9: "नवांश", D10: "दशांश", D12: "द्वादशांश",
  D16: "षोडशांश", D20: "विंशांश", D24: "चतुर्विंशांश", D27: "सप्तविंशांश", D30: "त्रिंशांश", D40: "खवेदांश", D45: "अक्षवेदांश", D60: "षष्ट्यंश",
};
const fmtDeg = (x: number) => { const d = ((x % 30) + 30) % 30; const g = Math.floor(d); const m = Math.min(59, Math.floor((d - g) * 60)); return `${g}°${String(m).padStart(2, "0")}'`; };
const nakOf = (absLon: number) => NAK_27[Math.floor((((absLon % 360) + 360) % 360) / (360 / 27)) % 27];

export function buildVargaChart(k: KundaliIn, code: VargaCode): VargaChartData {
  const ascSign = vargaSign(k.ascendant_lon, code);
  const ascAbs = vargaLongitude(k.ascendant_lon, code);
  const planets: VargaPlanetRow[] = k.planets.map((p) => {
    const sign = vargaSign(p.lon, code), abs = vargaLongitude(p.lon, code);
    return { name: p.name, abbr: p.abbr, color: p.color || "#2a1b0e", sign, house: ((sign - ascSign + 12) % 12) + 1, degree: fmtDeg(abs), nakshatra: nakOf(abs) };
  });
  const houses = Array.from({ length: 12 }, (_, i) => ({ house: i + 1, sign: (ascSign + i) % 12, planets: planets.filter((p) => p.house === i + 1) }));
  return { code, title: `${code} ${VARGA_HI[code]} (${VARGA_NAMES[code]})`, ascSign, asc: { degree: fmtDeg(ascAbs), nakshatra: nakOf(ascAbs) }, planets, houses };
}
export const ALL_VARGAS = SHODASHAVARGA;
