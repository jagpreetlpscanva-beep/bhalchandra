import {
  DEFAULT_SETTINGS, DEFAULT_KP_EVENTS, DEFAULT_LK_AGEMAP, DEFAULT_LK_RULES,
  type AstroKey, type AstroSettings, type KpEventRule, type LkAgeRow, type LkRule,
} from "./defaults";
import { PLANET_NAMES } from "./core";

const clampInt = (v: unknown, lo: number, hi: number, fb: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
};
const str = (v: unknown, max = 4000) => String(v ?? "").trim().slice(0, max);
const houses = (v: unknown): number[] => {
  const arr = Array.isArray(v) ? v : String(v ?? "").split(/[,\s;/|-]+/);
  const out = new Set<number>();
  for (const x of arr) { const n = Number(x); if (Number.isInteger(n) && n >= 1 && n <= 12) out.add(n); }
  return [...out].sort((a, b) => a - b);
};

export function sanitizeSettings(v: unknown): AstroSettings {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const w = Array.isArray(o.kpLevelWeights) ? o.kpLevelWeights : DEFAULT_SETTINGS.kpLevelWeights;
  const minAge = clampInt(o.lkMinAge, 1, 90, 1);
  const maxAge = clampInt(o.lkMaxAge, minAge, 120, 90);
  return {
    chalitDefaultSystem: o.chalitDefaultSystem === "equal" ? "equal" : "sripati",
    equalHouseMode: o.equalHouseMode === "cusp" ? "cusp" : "madhya",
    kpDefaultRahu: o.kpDefaultRahu === "true" ? "true" : "mean",
    kpLevelWeights: [0, 1, 2, 3].map((i) => clampInt(w[i], 0, 100, DEFAULT_SETTINGS.kpLevelWeights[i])) as AstroSettings["kpLevelWeights"],
    lkShowDraftByDefault: o.lkShowDraftByDefault === true,
    lkMinAge: minAge,
    lkMaxAge: maxAge,
  };
}

export function sanitizeKpEvents(v: unknown): KpEventRule[] {
  if (!Array.isArray(v)) throw new Error("Expected an array of events");
  const seen = new Set<string>();
  return v.map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    let id = str(o.id, 60).replace(/[^a-zA-Z0-9_-]/g, "") || `event${i + 1}`;
    while (seen.has(id)) id += "x";
    seen.add(id);
    const name = str(o.name, 120);
    if (!name) throw new Error(`Event ${i + 1}: name is required`);
    const positive = houses(o.positive), negative = houses(o.negative);
    const neutral = houses(o.neutral).filter((h) => !positive.includes(h) && !negative.includes(h));
    const overlap = positive.filter((h) => negative.includes(h));
    if (overlap.length) throw new Error(`Event "${name}": house ${overlap.join(",")} cannot be both positive and negative`);
    return { id, name, primaryHouse: clampInt(o.primaryHouse, 1, 12, 1), positive, negative, neutral, enabled: o.enabled !== false, notes: str(o.notes, 500) };
  });
}

export function sanitizeAgeMap(v: unknown): LkAgeRow[] {
  if (!Array.isArray(v)) throw new Error("Expected an array of age rows");
  const byAge = new Map<number, LkAgeRow>();
  v.forEach((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const age = Number(o.age), house = Number(o.lagnaHouse ?? o.house);
    if (!Number.isInteger(age) || age < 1 || age > 120) throw new Error(`Row ${i + 1}: age must be a whole number 1–120`);
    if (!Number.isInteger(house) || house < 1 || house > 12) throw new Error(`Row ${i + 1} (age ${age}): house must be 1–12`);
    byAge.set(age, { age, lagnaHouse: house, status: o.status === "approved" ? "approved" : "draft", source: str(o.source, 500) });
  });
  return [...byAge.values()].sort((a, b) => a.age - b.age);
}

export function sanitizeLkRules(v: unknown): LkRule[] {
  if (!Array.isArray(v)) throw new Error("Expected an array of rules");
  const seen = new Set<string>();
  return v.map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const planetRaw = str(o.planet, 20);
    const planet = planetRaw.toLowerCase() === "any" || planetRaw === "" ? "Any" : (PLANET_NAMES as readonly string[]).find((p) => p.toLowerCase() === planetRaw.toLowerCase());
    if (!planet) throw new Error(`Rule ${i + 1}: unknown planet "${planetRaw}"`);
    const house = clampInt(o.house, 0, 12, 0);
    let id = str(o.id, 60).replace(/[^a-zA-Z0-9_-]/g, "") || `lk${Date.now().toString(36)}${i}`;
    while (seen.has(id)) id += "x";
    seen.add(id);
    return {
      id, planet, house,
      phal: str(o.phal), upay: str(o.upay), parhez: str(o.parhez), source: str(o.source, 500),
      status: o.status === "approved" ? "approved" : "draft",
      enabled: o.enabled === false || o.enabled === "false" || o.enabled === "0" ? false : true,
    };
  });
}

export function sanitizeFor(key: AstroKey, v: unknown): unknown {
  if (key === "settings") return sanitizeSettings(v);
  if (key === "kpEvents") return sanitizeKpEvents(v);
  if (key === "lkAgeMap") return sanitizeAgeMap(v);
  return sanitizeLkRules(v);
}
export function defaultFor(key: AstroKey): unknown {
  if (key === "settings") return DEFAULT_SETTINGS;
  if (key === "kpEvents") return DEFAULT_KP_EVENTS;
  if (key === "lkAgeMap") return DEFAULT_LK_AGEMAP;
  return DEFAULT_LK_RULES;
}
export const isAstroKey = (k: string): k is AstroKey => ["settings", "kpEvents", "lkAgeMap", "lkRules"].includes(k);
