import test from "node:test";
import assert from "node:assert/strict";
import { aspectTarget, planetAspects, planetEn, PLANET_ASPECTS } from "../app/components/prescription/AspectChart";

const houses = (planet: Parameters<typeof planetAspects>[0], house: number) => planetAspects(planet, house).map((h) => h.house);

test("Saturn in house 5 aspects houses 7, 11 and 2", () => {
  assert.deepEqual(houses("Saturn", 5), [7, 11, 2]); // 3rd, 7th, 10th
});

test("aspect target formula wraps around 12", () => {
  assert.equal(aspectTarget(1, 7), 7);
  assert.equal(aspectTarget(12, 7), 6);
  assert.equal(aspectTarget(9, 3), 11);
  assert.equal(aspectTarget(9, 10), 6);
});

test("every planet casts the 7th; special aspects per spec", () => {
  for (const [p, list] of Object.entries(PLANET_ASPECTS)) assert.ok(list.includes(7), p);
  assert.deepEqual(PLANET_ASPECTS.Mars, [4, 7, 8]);
  assert.deepEqual(PLANET_ASPECTS.Jupiter, [5, 7, 9]);
  assert.deepEqual(PLANET_ASPECTS.Saturn, [3, 7, 10]);
  assert.deepEqual(PLANET_ASPECTS.Rahu, [5, 7, 9]);
  assert.deepEqual(PLANET_ASPECTS.Ketu, [5, 7, 9]);
  assert.deepEqual(PLANET_ASPECTS.Sun, [7]);
});

test("Hindi planet keys map to English for display only", () => {
  assert.equal(planetEn("शनि"), "Saturn");
  assert.equal(planetEn("चंद्र"), "Moon");
  assert.equal(planetEn("राहु"), "Rahu");
  assert.equal(planetEn("Saturn"), "Saturn");
  assert.equal(planetEn("???"), null);
});
