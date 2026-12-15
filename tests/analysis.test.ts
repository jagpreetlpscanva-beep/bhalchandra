import test from "node:test";
import assert from "node:assert/strict";
import { AV_PLANETS, BAV_TOTALS, SAV_TOTAL, computeAshtakvarga, trikonaShodhana, ekadhipatyaShodhana } from "../lib/astro/ashtakvarga";
import { computeAnalysis } from "../lib/astro/analysis";

const B = { year: 1995, month: 8, day: 15, hour: 10, min: 30, lat: 26.85, lon: 80.95, tzone: 5.5 };

test("every Bhinnashtakvarga has its classical total and SAV is 337", () => {
  const a = computeAnalysis(B);
  for (const p of AV_PLANETS) assert.equal(a.ashtakvarga.bav[p].total, BAV_TOTALS[p], p);
  assert.equal(a.ashtakvarga.savTotal, SAV_TOTAL);
});

test("totals hold for any placement", () => {
  const av = computeAshtakvarga({ signs: { Sun: 3, Moon: 11, Mars: 0, Mercury: 5, Jupiter: 8, Venus: 2, Saturn: 6 }, ascSign: 9 });
  assert.equal(av.savTotal, 337);
});

test("trikona shodhana", () => {
  const v = [4, 3, 5, 2, 6, 1, 7, 0, 3, 4, 2, 5];
  const t = trikonaShodhana(v);
  assert.deepEqual([t[0], t[4], t[8]], [1, 3, 0]);   // fire: 4,6,3 → min 3
  assert.deepEqual([t[3], t[7], t[11]], [2, 0, 5]);  // water has a zero → untouched
});

test("ekadhipatya shodhana", () => {
  const v = new Array(12).fill(0); v[0] = 5; v[7] = 3;
  const none = new Array(12).fill(false);
  assert.deepEqual(ekadhipatyaShodhana(v, none).slice(0, 8).filter((x) => x), [3, 3]);
  const occ = none.slice(); occ[0] = true; occ[7] = true;
  assert.equal(ekadhipatyaShodhana(v, occ)[0], 5);
});

test("analysis is well-formed", () => {
  const a = computeAnalysis(B);
  assert.equal(a.planets.length, 9);
  assert.equal(a.dasha.length, 9);
  assert.ok(a.dasha.some((d) => d.status === "current"));
  assert.ok(a.doshas.length >= 9);
  assert.equal(a.transit.length, 7);
});
