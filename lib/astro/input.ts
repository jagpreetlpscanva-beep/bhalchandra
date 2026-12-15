import { CITIES } from "../calculators";
import type { BirthInput } from "./core";

/** Parse + validate the shared birth form body used by every /api/astro/* route. */
export function parseBirth(b: Record<string, unknown>): { ok: true; birth: BirthInput; place: string } | { ok: false; message: string } {
  const [y, m, d] = String(b.dob || "").split("-").map(Number);
  const [hh, mm] = String(b.tob || "12:00").split(":").map(Number);
  if (!y || !m || !d || m > 12 || d > 31 || y < 1800 || y > 2200) return { ok: false, message: "Valid date of birth (YYYY-MM-DD) is required." };
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return { ok: false, message: "Valid time of birth (HH:MM, 24h) is required." };

  let lat = Number(b.lat), lon = Number(b.lon), tzone = b.tzone === "" || b.tzone === undefined ? NaN : Number(b.tzone);
  let place = String(b.place || "");
  if (!(Number.isFinite(lat) && Number.isFinite(lon) && (b.lat !== "" && b.lon !== "" && b.lat !== undefined && b.lon !== undefined && (lat !== 0 || lon !== 0)))) {
    const city = CITIES.find((c) => c.name.toLowerCase() === place.toLowerCase()) ?? CITIES.find((c) => c.name === "Lucknow") ?? CITIES[0];
    lat = city.lat; lon = city.lon; tzone = city.tzone; place = city.name;
  } else if (!Number.isFinite(tzone)) tzone = 5.5;
  if (Math.abs(lat) > 89 || Math.abs(lon) > 180 || Math.abs(tzone) > 14) return { ok: false, message: "Latitude/longitude/timezone out of range." };
  return { ok: true, birth: { year: y, month: m, day: d, hour: hh, min: mm, lat, lon, tzone }, place };
}
