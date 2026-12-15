import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as C from "../lib/astro/core";
import { computeKpChart, houseSignificators, planetSignifications, evaluateEvents, rulingPlanets } from "../lib/astro/kp";
import { computeChalit, chalitHouses, sripatiMadhya } from "../lib/astro/chalit";
import { computeVarshphal, annualHouseOf } from "../lib/astro/lalkitab";
import { cyclicDraftAgeMap, DEFAULT_KP_EVENTS, DEFAULT_LK_AGEMAP, DEFAULT_LK_RULES } from "../lib/astro/defaults";
import { parseCsv, toCsv, LKRULE_HEADERS } from "../lib/astro/csv";
import { sanitizeLkRules, sanitizeKpEvents, sanitizeAgeMap } from "../lib/astro/validate";
import * as vedic from "../lib/vedic";
import { computeKundli } from "../lib/vedic";

const fx = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "kp-reference-tests.json"), "utf8"));
const TOL = 0.02;
const noSS = (l: C.Lords) => ({ sign: l.sign, star: l.star, sub: l.sub });
const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** local birth fields from the fixture's UTC JD (all fixture charts are IST). */
function birthFrom(c: { utc_jd: number; lat: number; lon: number }) {
  const l = new Date(C.jdToDate(c.utc_jd).getTime() + 5.5 * 3600 * 1000);
  return { year: l.getUTCFullYear(), month: l.getUTCMonth() + 1, day: l.getUTCDate(), hour: l.getUTCHours(), min: Math.round(l.getUTCMinutes() + l.getUTCSeconds() / 60), lat: c.lat, lon: c.lon, tzone: 5.5 };
}

test("fixture has 10 charts", () => assert.equal(fx.charts.length, 10));

for (const c of fx.charts) {
  test(`KP reference: ${c.name}`, () => {
    const date = C.jdToDate(c.utc_jd);
    assert.ok(Math.abs(C.kpAyanamsa(date) - c.kp_ayanamsa_deg) < TOL, "ayanamsa");

    // Sign + Star lords match the fixture exactly. NOTE: the fixture's sub_lord / sub_sub_lord
    // columns equal the star lord in all 210 entries (not real KP data), so sub lords are
    // verified separately against textbook boundaries in "KP sub-lord table".
    for (const cu of c.placidus_cusps) {
      const l = C.lordsOf(cu.lon);
      assert.deepEqual([l.sign, l.star], [cu.sign_lord, cu.star_lord], `cusp ${cu.house} sign/star lords`);
    }
    for (const [k, pl] of Object.entries<any>(c.planets)) {
      const l = C.lordsOf(pl.lon);
      assert.deepEqual([l.sign, l.star], [pl.sign_lord, pl.star_lord], `${k} sign/star lords`);
    }

    // engine vs fixture (computed at the exact JD, no minute rounding)
    const ay = C.kpAyanamsa(date);
    const pc = C.placidusCuspsTropical(date, c.lat, c.lon);
    const cusps = pc.cusps.map((x) => C.norm360(x - ay));
    c.placidus_cusps.forEach((cu: any, i: number) => {
      assert.ok(diff(cusps[i], cu.lon) < TOL, `cusp ${cu.house}: ${cusps[i]} vs ${cu.lon}`);
      if (!C.nearBoundary(cu.lon, TOL, 2)) assert.deepEqual(noSS(C.lordsOf(cusps[i])), noSS(C.lordsOf(cu.lon)), `cusp ${cu.house} lords from engine lon`);
    });
    assert.ok(diff(cusps[0], c.ascendant) < TOL, "ascendant");
    assert.ok(diff(cusps[9], c.mc) < TOL, "mc");

    const planets = C.siderealPlanets(date, "kp", "mean");
    for (const p of planets) {
      const ref = c.planets[p.name === "Rahu" ? "Rahu(mean)" : p.name];
      assert.ok(diff(p.lon, ref.lon) < TOL, `${p.name}: ${p.lon} vs ${ref.lon}`);
      if (!C.nearBoundary(ref.lon, TOL, 2)) assert.deepEqual(noSS(C.lordsOf(p.lon)), noSS(C.lordsOf(ref.lon)), `${p.name} lords from engine lon`);
    }
    const ra = planets.find((p) => p.name === "Rahu")!, ke = planets.find((p) => p.name === "Ketu")!;
    assert.ok(diff(ke.lon, ra.lon + 180) < 1e-9, "Ketu is exactly 180° from Rahu");

    // Sripati from the fixture's own Asc/MC reproduces the fixture bhava starts
    const { starts } = chalitHouses(c.ascendant, c.mc, "sripati");
    c.sripati_cusps.forEach((s: number, i: number) => assert.ok(diff(starts[i], s) < 0.01, `sripati ${i + 1}`));
  });
}

test("KP sub-lord table (textbook Ashwini/Bharani subdivisions)", () => {
  // Ashwini: Ke 0°–0°46'40", Ve –3°00', Su –3°40', Mo –5°20', Ma –6°20'40"(approx), Ra, Ju, Sa, Me
  const sub = (lon: number) => C.lordsOf(lon).sub;
  assert.deepEqual([sub(0.5), sub(1.0), sub(3.2), sub(4.0), sub(5.5)], ["Ketu", "Venus", "Sun", "Moon", "Mars"]);
  assert.equal(C.lordsOf(0).subSub, "Ketu");
  assert.equal(C.lordsOf(13.3333 + 0.5).sub, "Venus");        // Bharani starts with Venus
  assert.equal(C.lordsOf(13.3333 + 0.5).star, "Venus");
  // 243 distinct star/sub segments (27 x 9) around the zodiac
  const seen = new Set<string>();
  for (let i = 0; i < 360 * 200; i++) { const l = C.lordsOf(i / 200 + 0.0001); seen.add(`${Math.floor(((i / 200) * 27) / 360)}-${l.sub}`); }
  assert.equal(seen.size, 243);
});

test("computeKpChart wiring (houses, rahu toggle)", () => {
  const c = fx.charts[0];
  const ch = computeKpChart(birthFrom(c), "mean");
  assert.equal(ch.cusps.length, 12);
  assert.equal(ch.planets.length, 9);
  ch.planets.forEach((p) => assert.ok(p.house >= 1 && p.house <= 12));
  const t = computeKpChart(birthFrom(c), "true");
  const rm = ch.planets.find((p) => p.name === "Rahu")!, rt = t.planets.find((p) => p.name === "Rahu")!;
  assert.ok(diff(rm.lon, rt.lon) < 2, "true node within ~2° of mean node");
  assert.ok(diff(t.planets.find((p) => p.name === "Ketu")!.lon, rt.lon + 180) < 1e-9);
  assert.equal(ch.planets.find((p) => p.name === "Sun")!.lon, t.planets.find((p) => p.name === "Sun")!.lon);
});

test("KP significators, significations, ruling planets, events", () => {
  const ch = computeKpChart(birthFrom(fx.charts[1]));
  const hs = houseSignificators(ch);
  hs.forEach((h) => { assert.equal(h.D[0], ch.cusps[h.house - 1].lords.sign); assert.deepEqual(h.B, h.occupants); });
  const ps = planetSignifications(ch);
  ps.forEach((p) => assert.ok(p.all.length >= 0 && p.all.every((h) => h >= 1 && h <= 12)));
  const ev = evaluateEvents(ch, DEFAULT_KP_EVENTS);
  assert.equal(ev.length, DEFAULT_KP_EVENTS.length);
  ev.forEach((e) => assert.ok(["Favourable", "Unfavourable", "Mixed", "Inconclusive"].includes(e.verdict)));
  const rp = rulingPlanets(new Date("2026-12-02T08:00:00Z"), 26.8467, 80.9462, 5.5);
  assert.equal(rp.items.length, 7);
  assert.equal(rp.items[0].role, "Day lord");
  // 2 Dec 2026 is a Wednesday (13:30 IST) → Mercury
  assert.equal(rp.items[0].planet, "Mercury");
});

test("event scoring is rule-driven", () => {
  const ch = computeKpChart(birthFrom(fx.charts[2]));
  const sub = ch.cusps[6].lords.sub;
  const sig = planetSignifications(ch).find((p) => p.planet === sub)!;
  const only = [{ id: "t", name: "T", primaryHouse: 7, positive: sig.all, negative: [], neutral: [], enabled: true, notes: "" }];
  const r = evaluateEvents(ch, only)[0];
  assert.equal(r.verdict, sig.all.length ? "Favourable" : "Inconclusive");
  const neg = evaluateEvents(ch, [{ ...only[0], positive: [], negative: sig.all }])[0];
  assert.equal(neg.verdict, sig.all.length ? "Unfavourable" : "Inconclusive");
  assert.equal(evaluateEvents(ch, [{ ...only[0], enabled: false }]).length, 0);
});

test("existing lib/vedic.ts exports are intact", () => {
  const expected = ["RASHIS", "computePanchang", "PLANET_COLORS", "isPlanetRetrograde", "computeKundli", "chartSvgDataUri", "divisionalSign", "divisionalChartSvgDataUri", "computeFullDasha"];
  for (const n of expected) assert.ok(n in vedic, `missing export ${n}`);
});

test("Lahiri helper stays in sync with vedic.ts ascendant", () => {
  const b = birthFrom(fx.charts[0]);
  const k = computeKundli({ ...b });
  const at = C.birthInstantUTC(b);
  const asc = C.norm360(C.tropicalAscMc(at, b.lat, b.lon).asc - C.vedicLahiriAyanamsa(at));
  assert.ok(diff(asc, k.ascendant_lon) < 0.001, `${asc} vs ${k.ascendant_lon}`);
});

test("Chalit: longitude/rashi/nakshatra unchanged, houses valid, systems differ sensibly", () => {
  for (const c of fx.charts) {
    const b = birthFrom(c);
    const k = computeKundli({ ...b });
    for (const sys of ["sripati", "equal"] as const) {
      const r = computeChalit(b, sys);
      assert.equal(r.planets.length, 9);
      r.planets.forEach((p, i) => {
        assert.equal(p.lon, k.planets[i].lon);
        assert.equal(p.sign, k.planets[i].sign);
        assert.equal(p.nakshatra, k.planets[i].nakshatra);
        assert.equal(p.lagnaHouse, k.planets[i].house);
        assert.ok(p.chalitHouse >= 1 && p.chalitHouse <= 12);
        assert.equal(p.changed, p.chalitHouse !== p.lagnaHouse);
        // a planet can only shift by one house
        const d = Math.min((p.chalitHouse - p.lagnaHouse + 12) % 12, (p.lagnaHouse - p.chalitHouse + 12) % 12);
        assert.ok(d <= 1, `${p.en} moved ${d} houses`);
      });
      // houses partition the zodiac
      const total = r.houses.reduce((a, h) => a + C.norm360(h.end - h.start), 0);
      assert.ok(Math.abs(total - 360) < 1e-6, "houses cover 360°");
    }
  }
});

test("Sripati madhya hits the angles; equal-house offsets", () => {
  const m = sripatiMadhya(127.8, 36.0);
  assert.equal(m[0], 127.8); assert.equal(m[9], 36); assert.ok(diff(m[3], 216) < 1e-9); assert.ok(diff(m[6], 307.8) < 1e-9);
  const e = chalitHouses(100, 10, "equal", "madhya");
  assert.ok(diff(e.starts[0], 85) < 1e-9 && diff(e.madhya[0], 100) < 1e-9);
  const ec = chalitHouses(100, 10, "equal", "cusp");
  assert.ok(diff(ec.starts[0], 100) < 1e-9);
});

test("Lal Kitab: nothing invented, mapping gates the chart", () => {
  // Production seeds the standard cyclic age map as approved (90 rows); remedy RULES are never seeded.
  assert.equal(DEFAULT_LK_AGEMAP.length, 90);
  assert.equal(DEFAULT_LK_RULES.length, 0);
  const b = birthFrom(fx.charts[0]);
  const none = computeVarshphal(b, 5, [], []);
  assert.equal(none.usable, false);
  assert.equal(none.annualHouses, null);
  const draft = cyclicDraftAgeMap(1, 90);
  assert.equal(draft.length, 90);
  assert.ok(draft.every((r) => r.status === "draft"));
  assert.equal(computeVarshphal(b, 5, draft, []).usable, false);
  const inc = computeVarshphal(b, 5, draft, [], true);
  assert.equal(inc.usable, true);
  // cyclic draft reproduces annual = ((natal-1)+age)%12+1
  inc.planets.forEach((p) => assert.equal(p.annualHouse, ((p.natalHouse - 1 + 5) % 12) + 1));
  const approved = draft.map((r) => ({ ...r, status: "approved" as const }));
  const rules = sanitizeLkRules([{ planet: "Sun", house: 0, phal: "p", upay: "u", parhez: "x", source: "s", status: "approved" }, { planet: "Moon", house: 0, phal: "d", status: "draft" }]);
  const out = computeVarshphal(b, 12, approved, rules);
  assert.equal(out.usable, true);
  assert.ok(out.rules.every((r) => r.rule.status === "approved"));
  assert.equal(out.rules.length, 1);
  assert.equal(annualHouseOf(5, 5), 1);
  assert.equal(out.period.from, `${b.year + 11}-${String(b.month).padStart(2, "0")}-${String(b.day).padStart(2, "0")}`);
});

test("CSV round trip incl. quotes/commas/newlines/Hindi", () => {
  const rules = sanitizeLkRules([{ id: "a1", planet: "Saturn", house: 8, phal: 'line1, "quoted"\nline2', upay: "जल प्रवाह", parhez: "", source: "book p.1", status: "approved", enabled: true }]);
  const csv = toCsv(LKRULE_HEADERS, rules as unknown as Record<string, unknown>[]);
  const back = sanitizeLkRules(parseCsv(csv));
  assert.deepEqual(back, rules);
  assert.throws(() => parseCsv('a,b\n"x,y'));
  assert.throws(() => sanitizeLkRules([{ planet: "Pluto" }]));
  assert.throws(() => sanitizeAgeMap([{ age: 0, lagnaHouse: 1 }]));
  assert.throws(() => sanitizeAgeMap([{ age: 3, lagnaHouse: 13 }]));
  assert.throws(() => sanitizeKpEvents([{ name: "x", positive: [1], negative: [1] }]));
  assert.equal(sanitizeAgeMap(parseCsv("age,lagnaHouse,status,source\n3,5,approved,x\n3,6,draft,y")).length, 1);
});
