import * as A from "astronomy-engine";

const DEG = Math.PI / 180;
const norm360 = (x: number) => ((x % 360) + 360) % 360;

/** Geocentric Moon position in the ecliptic-of-date frame, AU, as a cartesian vector. */
function moonXYZ(date: Date): [number, number, number] {
  const m = A.EclipticGeoMoon(date);
  const lon = m.lon * DEG, lat = m.lat * DEG, r = m.dist;
  return [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)];
}

/**
 * True (osculating) ascending node of the Moon, tropical longitude of date, degrees.
 * The node is where the Moon's instantaneous orbital plane (normal h = r x v) crosses the ecliptic going
 * north: longitude = atan2(h_x, -h_y). This is the definition Swiss Ephemeris uses for its true node.
 */
export function trueNodeTropOsculating(date: Date): number {
  const dtMs = 15 * 60 * 1000; // central difference, +/- 15 min
  const a = moonXYZ(new Date(date.getTime() - dtMs)), b = moonXYZ(new Date(date.getTime() + dtMs)), r = moonXYZ(date);
  const v: [number, number, number] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const hx = r[1] * v[2] - r[2] * v[1];
  const hy = r[2] * v[0] - r[0] * v[2];
  return norm360(Math.atan2(hx, -hy) / DEG);
}
