import test from "node:test";
import assert from "node:assert/strict";
import { vargaSign, vargaLongitude } from "../lib/varga";

test("Parashari varga boundary examples", () => {
  assert.equal(vargaSign(0, "D9"), 0); // Aries
  assert.equal(vargaSign(29.9, "D9"), 8); // Sagittarius
  assert.equal(vargaSign(30, "D9"), 9); // Capricorn
  assert.equal(vargaSign(30, "D10"), 9); // Taurus 0° -> Capricorn
  assert.equal(vargaSign(10, "D2"), 4); // Aries 10° -> Leo
  assert.equal(vargaSign(20, "D2"), 3); // Aries 20° -> Cancer
  assert.equal(vargaSign(40, "D2"), 3); // Taurus 10° -> Cancer
  assert.equal(vargaSign(3, "D30"), 0); // Aries 3° -> Aries
  assert.equal(vargaSign(33, "D30"), 1); // Taurus 3° -> Taurus
});

// ---- Independent reference (explicit BPHS tables) used to cross-check every boundary ----
import { SHODASHAVARGA, type VargaCode } from "../lib/varga";
const N: Record<VargaCode, number> = { D1: 1, D2: 2, D3: 3, D4: 4, D7: 7, D9: 9, D10: 10, D12: 12, D16: 16, D20: 20, D24: 24, D27: 27, D30: 6, D40: 40, D45: 45, D60: 60 };
const kind = (s: number) => (["movable", "fixed", "dual"] as const)[s % 3];
const odd = (s: number) => s % 2 === 0; // Aries (0) is an odd sign
function reference(sign: number, k: number, d: VargaCode): number {
  const m = (n: number) => (((n % 12) + 12) % 12);
  switch (d) {
    case "D1": return sign;
    case "D2": return odd(sign) ? [4, 3][k] : [3, 4][k];
    case "D3": return m(sign + [0, 4, 8][k]);
    case "D4": return m(sign + [0, 3, 6, 9][k]);
    case "D7": return m((odd(sign) ? sign : sign + 6) + k);
    case "D9": return m(sign * 9 + k);
    case "D10": return m((odd(sign) ? sign : sign + 8) + k);
    case "D12": return m(sign + k);
    case "D16": return m({ movable: 0, fixed: 4, dual: 8 }[kind(sign)] + k);
    case "D20": return m({ movable: 0, fixed: 8, dual: 4 }[kind(sign)] + k);
    case "D24": return m((odd(sign) ? 4 : 3) + k);
    case "D27": return m([0, 3, 6, 9][sign % 4] + k); // fire, earth, air, water -> Aries, Cancer, Libra, Capricorn
    case "D40": return m((odd(sign) ? 0 : 6) + k);
    case "D45": return m({ movable: 0, fixed: 4, dual: 8 }[kind(sign)] + k);
    case "D60": return m(sign + k);
    default: throw new Error("D30 handled separately");
  }
}
// Width of each division in degrees, as exact rationals n/30 to avoid float noise in the test itself.
const edge = (k: number, n: number) => (k * 30) / n;

test("all equal-division vargas: below / at / above every boundary, every sign", () => {
  for (const d of SHODASHAVARGA) {
    if (d === "D30") continue;
    const n = N[d];
    for (let sign = 0; sign < 12; sign++) for (let k = 0; k < n; k++) {
      const lo = sign * 30 + edge(k, n), hi = sign * 30 + edge(k + 1, n);
      const want = reference(sign, k, d);
      assert.equal(vargaSign(lo, d), want, `${d} sign ${sign} part ${k} at start (${lo})`);
      assert.equal(vargaSign(lo + 1e-6, d), want, `${d} sign ${sign} part ${k} just above start`);
      assert.equal(vargaSign(hi - 1e-6, d), want, `${d} sign ${sign} part ${k} just below end`);
      if (k === n - 1) {
        // the next sign's first part must begin exactly at hi (wrap at 360 handled by modulo)
        assert.equal(vargaSign(hi % 360, d), reference((sign + 1) % 12, 0, d), `${d} sign ${sign} end -> next sign`);
      }
    }
  }
});

test("D30 Trimshamsha boundaries (odd and even signs)", () => {
  const oddMap: [number, number][] = [[0, 0], [5, 10], [10, 8], [18, 2], [25, 6]];  // start deg -> sign
  const evenMap: [number, number][] = [[0, 1], [5, 5], [12, 11], [20, 9], [25, 7]];
  const ends = (map: [number, number][]) => map.map(([s], i) => (i + 1 < map.length ? map[i + 1][0] : 30));
  for (const [signs, map] of [[[0, 2, 4, 6, 8, 10], oddMap], [[1, 3, 5, 7, 9, 11], evenMap]] as const) {
    const e = ends(map as [number, number][]);
    for (const sign of signs) (map as [number, number][]).forEach(([start, dest], i) => {
      assert.equal(vargaSign(sign * 30 + start, "D30"), dest, `sign ${sign} at ${start}`);
      assert.equal(vargaSign(sign * 30 + start + 1e-6, "D30"), dest);
      assert.equal(vargaSign(sign * 30 + e[i] - 1e-6, "D30"), dest, `sign ${sign} below ${e[i]}`);
    });
  }
});

test("hand-computed spot checks", () => {
  assert.equal(vargaSign(95, "D7"), 10);   // Cancer 5° (even): starts 7th = Capricorn, part 1 -> Aquarius
  assert.equal(vargaSign(148, "D12"), 3);  // Leo 28°: part 11 from Leo -> Cancer
  assert.equal(vargaSign(30.5, "D60"), 2); // Taurus 0.5°: Taurus + 1 -> Gemini
  assert.equal(vargaSign(0, "D24"), 4);    // Aries 0° (odd) -> Leo
  assert.equal(vargaSign(30, "D24"), 3);   // Taurus 0° (even) -> Cancer
  assert.deepEqual([0, 30, 60, 90].map(l => vargaSign(l, "D27")), [0, 3, 6, 9]);
  assert.equal(vargaSign(360, "D9"), 0);   // wraps
  assert.equal(vargaSign(-0.0001, "D9"), 11);
  assert.throws(() => vargaSign(NaN, "D9"), RangeError);
});

import { buildVargaChart } from "../lib/vargaChart";
test("D30 vargaLongitude scales inside unequal parts; chart builder uses whole-sign houses", () => {
  // Aries (odd) 5..10 = Saturn part (Aquarius), width 5: 7.5deg is mid-part -> 15deg in sign
  assert.ok(Math.abs((vargaLongitude(7.5, "D30") % 30) - 15) < 1e-6);
  // Aries 10..18 = Jupiter part width 8: 14deg is mid-part -> 15deg
  assert.ok(Math.abs((vargaLongitude(14, "D30") % 30) - 15) < 1e-6);
  const k = { ascendant_lon: 0, planets: [{ name: "सूर्य", abbr: "सू", lon: 29.9 }, { name: "चंद्र", abbr: "चं", lon: 30 }] };
  const c = buildVargaChart(k, "D9");
  assert.equal(c.ascSign, 0);
  assert.equal(c.planets[0].sign, 8);   // 29.9 Aries -> Sagittarius
  assert.equal(c.planets[1].sign, 9);   // 0 Taurus -> Capricorn
  assert.equal(c.planets[1].house, 10);
  assert.equal(c.houses.length, 12);
});
