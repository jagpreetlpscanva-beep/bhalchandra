import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeKundli, computeFullDasha, ayanamsa } from "../lib/vedic";
import { calcSettingsFor } from "../lib/calcSettings";
import { parashariAspects, ASPECT_COUNTS, aspectedSign } from "../lib/aspects";

const ref = JSON.parse(readFileSync(new URL("./swe-reference.json", import.meta.url), "utf8"));
const NAMES: Record<string, string> = { Sun: "सूर्य", Moon: "चंद्र", Mars: "मंगल", Mercury: "बुध", Jupiter: "गुरु", Venus: "शुक्र", Saturn: "शनि" };
const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const lonOf = (k: ReturnType<typeof computeKundli>, hi: string) => k.planets.find(p => p.name === hi)!.lon;

test("Lahiri ayanamsa matches Swiss Ephemeris (<0.0005 deg)", () => {
  for (const c of ref.cases) {
    const i = c.input;
    const at = new Date(Date.UTC(i.year, i.month - 1, i.day, i.hour, i.min) - i.tzone * 3600e3);
    assert.ok(diff(ayanamsa(at), c.ayanamsa) < 0.0005, `${i.year}: ${ayanamsa(at)} vs ${c.ayanamsa}`);
  }
});

test("planets, ascendant and mean Rahu match Swiss Ephemeris within 0.02 deg", () => {
  for (const c of ref.cases) {
    const k = computeKundli(c.input);
    assert.ok(diff(k.ascendant_lon, c.asc) < 0.02, `asc ${c.input.year}`);
    for (const [en, hi] of Object.entries(NAMES)) assert.ok(diff(lonOf(k, hi), c.planets[en]) < 0.02, `${en} ${c.input.year}`);
    assert.ok(diff(lonOf(k, "राहु"), c.planets.MeanRahu) < 0.001, `mean Rahu ${c.input.year}`);
  }
});

test("true Rahu option matches Swiss true node within 0.05 deg and differs from mean", () => {
  let differs = 0;
  for (const c of ref.cases) {
    const k = computeKundli({ ...c.input, rahuMode: "true" });
    assert.ok(diff(lonOf(k, "राहु"), c.planets.TrueRahu) < 0.05, `true Rahu ${c.input.year}`);
    if (diff(lonOf(k, "राहु"), c.planets.MeanRahu) > 0.01) differs++;
  }
  assert.ok(differs > 0);
});

test("Ketu is exactly 180 deg from Rahu in both modes; mean is the default", () => {
  for (const c of ref.cases) for (const mode of [undefined, "mean", "true"] as const) {
    const k = computeKundli({ ...c.input, rahuMode: mode });
    assert.ok(Math.abs(((lonOf(k, "केतु") - lonOf(k, "राहु") + 360) % 360) - 180) < 1e-9);
  }
  const d = computeKundli(ref.cases[0].input), m = computeKundli({ ...ref.cases[0].input, rahuMode: "mean" });
  assert.equal(lonOf(d, "राहु"), lonOf(m, "राहु"));
});

test("whole-sign houses: house = sign offset from lagna + 1", () => {
  for (const c of ref.cases) {
    const k = computeKundli(c.input);
    for (const p of k.planets) assert.equal(p.house, ((p.rashi - k.asc_rashi + 12) % 12) + 1);
  }
});

test("settings snapshot is returned with every kundli and reflects the mode", () => {
  const a = computeKundli(ref.cases[0].input), b = computeKundli({ ...ref.cases[0].input, rahuMode: "true" });
  assert.deepEqual(a.settings, calcSettingsFor("mean"));
  assert.equal(b.settings.rahuMode, "true");
  for (const s of [a.settings, b.settings]) {
    assert.equal(s.ayanamsa, "lahiri"); assert.equal(s.houseSystem, "whole-sign"); assert.equal(s.dashaYearDays, 365.25); assert.equal(s.ketu, "rahu+180");
  }
});

test("saved settings reproduce the same chart", () => {
  const first = computeKundli({ ...ref.cases[3].input, rahuMode: "true" });
  const again = computeKundli({ ...ref.cases[3].input, rahuMode: first.settings.rahuMode });
  assert.deepEqual(again.planets.map(p => p.lon), first.planets.map(p => p.lon));
});

test("Parashari aspects: 7th for all; Mars 4/8, Jupiter 5/9, Saturn 3/10", () => {
  assert.deepEqual(ASPECT_COUNTS.Mars, [4, 7, 8]);
  assert.deepEqual(ASPECT_COUNTS.Jupiter, [5, 7, 9]);
  assert.deepEqual(ASPECT_COUNTS.Saturn, [3, 7, 10]);
  for (const g of ["Sun", "Moon", "Mercury", "Venus", "Rahu", "Ketu"] as const) assert.deepEqual(ASPECT_COUNTS[g], [7]);
  assert.equal(aspectedSign(0, 7), 6);   // Aries -> Libra
  assert.equal(aspectedSign(11, 4), 2);  // Pisces 4th -> Gemini (wraps)
  const a = parashariAspects({ Mars: 0, Saturn: 6, Sun: 6 }, 0);
  const has = (f: string, t: string | null, n: number) => a.some(x => x.from === f && x.to === t && x.aspect === n);
  assert.ok(has("Mars", "Saturn", 7) && has("Mars", "Sun", 7));   // Mars 7th -> Libra
  assert.ok(has("Mars", null, 4) && has("Mars", null, 8));         // Cancer, Scorpio empty
  assert.ok(has("Saturn", "Mars", 7) && has("Saturn", null, 3) && has("Saturn", null, 10));
  assert.equal(a.find(x => x.from === "Mars" && x.aspect === 4)!.targetHouse, 4);
});

test("Vimshottari: full-length mahadashas span exactly years x 365.25 days, are contiguous, and one is current", () => {
  const YEARS: Record<string, number> = { "केतु": 7, "शुक्र": 20, "सूर्य": 6, "चंद्र": 10, "मंगल": 7, "राहु": 18, "गुरु": 16, "शनि": 19, "बुध": 17 };
  const b = ref.cases[0].input;
  const birth = new Date(Date.UTC(b.year, b.month - 1, b.day, b.hour, b.min) - b.tzone * 3600e3);
  const moon = ref.cases[0].planets.Moon as number;
  const now = new Date(Date.UTC(2026, 11, 8));
  const md = computeFullDasha(moon, birth, now);
  for (let i = 0; i < md.length; i++) {
    if (i > 0) assert.equal(md[i].start.getTime(), md[i - 1].end.getTime(), "contiguous");
    const days = (md[i].end.getTime() - md[i].start.getTime()) / 86400e3;
    assert.ok(YEARS[md[i].lord], `known lord ${md[i].lord}`);
    assert.ok(Math.abs(days - YEARS[md[i].lord] * 365.25) < 1e-4, `${md[i].lord}: ${days}`);
  }
  const cur = md.filter(m => m.status === "current");
  assert.equal(cur.length, 1);
  assert.ok(cur[0].start <= now && now < cur[0].end);
});
