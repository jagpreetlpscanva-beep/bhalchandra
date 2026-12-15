/**
 * Default (seed) data + shared types for the advanced modules.
 * All of it is overridable from the admin screen and stored in MongoDB.
 */

export type ChalitSystem = "sripati" | "equal";
export type EqualHouseMode = "madhya" | "cusp";

export interface AstroSettings {
  chalitDefaultSystem: ChalitSystem;
  /** equal: Asc is the MIDDLE of house 1 (Indian bhava-chalit style) or the START of house 1 (Western equal house). */
  equalHouseMode: EqualHouseMode;
  kpDefaultRahu: "mean" | "true";
  /** weight of the strongest signification level (1..4) when scoring event houses */
  kpLevelWeights: [number, number, number, number];
  lkShowDraftByDefault: boolean;
  lkMinAge: number;
  lkMaxAge: number;
}

export const DEFAULT_SETTINGS: AstroSettings = {
  chalitDefaultSystem: "sripati",
  equalHouseMode: "madhya",
  kpDefaultRahu: "mean",
  kpLevelWeights: [4, 3, 2, 1],
  lkShowDraftByDefault: false,
  lkMinAge: 1,
  lkMaxAge: 90,
};

export interface KpEventRule {
  id: string;
  name: string;
  /** cusp whose SUB LORD is judged for this event (KP promise test) */
  primaryHouse: number;
  positive: number[];
  negative: number[];
  neutral: number[];
  enabled: boolean;
  notes: string;
}

/**
 * Textbook KP event-house groupings (K.S. Krishnamurti's Readers). They are
 * starting points only — the astrologer can edit every row in the admin screen.
 */
export const DEFAULT_KP_EVENTS: KpEventRule[] = [
  { id: "marriage", name: "Marriage", primaryHouse: 7, positive: [2, 7, 11], negative: [1, 6, 10], neutral: [], enabled: true, notes: "Cusp 7 sub lord. Standard KP: 2-7-11 promise, 1-6-10 deny." },
  { id: "child", name: "Child birth", primaryHouse: 5, positive: [2, 5, 11], negative: [1, 4, 10], neutral: [], enabled: true, notes: "Cusp 5 sub lord. Standard KP: 2-5-11 promise, 1-4-10 deny." },
  { id: "job", name: "Job / employment", primaryHouse: 10, positive: [2, 6, 10, 11], negative: [1, 5, 9], neutral: [], enabled: true, notes: "Cusp 10 sub lord. Standard KP: 2-6-10-11 gain, 1-5-9 loss/change." },
  { id: "education", name: "Higher education", primaryHouse: 9, positive: [4, 9, 11], negative: [3, 8, 12], neutral: [], enabled: true, notes: "Cusp 9 sub lord. Standard KP: 4-9-11 promise, 3-8-12 obstruct." },
  { id: "property", name: "Property purchase", primaryHouse: 4, positive: [4, 11, 12], negative: [3, 5, 10], neutral: [], enabled: true, notes: "Cusp 4 sub lord. Standard KP: 4-11-12 gain, 3-5-10 loss." },
  { id: "foreign", name: "Foreign travel / settlement", primaryHouse: 12, positive: [3, 9, 12], negative: [2, 4, 11], neutral: [], enabled: true, notes: "Cusp 12 sub lord. Standard KP: 3-9-12 promise, 2-4-11 deny." },
  { id: "health", name: "Recovery from illness", primaryHouse: 1, positive: [1, 5, 11], negative: [6, 8, 12], neutral: [], enabled: true, notes: "Cusp 1 sub lord. Standard KP: 1-5-11 recovery, 6-8-12 illness." },
  { id: "litigation", name: "Litigation / competition win", primaryHouse: 6, positive: [6, 11], negative: [5, 12], neutral: [], enabled: true, notes: "Cusp 6 sub lord. Standard KP: 6-11 victory, 5-12 defeat." },
];

/** One row per age (1..90): which natal house becomes the 1st house of that year's Varshphal chart. */
export interface LkAgeRow {
  age: number;
  /** natal house (1..12) placed as house 1 of the annual chart */
  lagnaHouse: number;
  status: "draft" | "approved";
  source: string;
}

export interface LkRule {
  id: string;
  /** English planet name or "Any" */
  planet: string;
  /** annual (Varshphal) house 1..12, 0 = any */
  house: number;
  phal: string;
  upay: string;
  parhez: string;
  source: string;
  status: "draft" | "approved";
  enabled: boolean;
}

/**
 * Default Lal Kitab age→house mapping using the standard cyclic method:
 * annual_house = ((natal_house - 1 + age) % 12) + 1
 * equivalently: lagnaHouse = ((1 - age) mod 12 + 12) mod 12, treating 0 as 12.
 * This is the most widely used approach in Lal Kitab Varshphal practice.
 * Admin can override any row or replace the entire table.
 */
export const DEFAULT_LK_AGEMAP: LkAgeRow[] = (() => {
  const rows: LkAgeRow[] = [];
  for (let age = 1; age <= 90; age++) {
    const m = (((1 - age) % 12) + 12) % 12;
    rows.push({ age, lagnaHouse: m === 0 ? 12 : m, status: "approved", source: "Standard cyclic method: annual_house = (natal_house − 1 + age) mod 12 + 1" });
  }
  return rows;
})();
export const DEFAULT_LK_RULES: LkRule[] = [];

/** Cyclic age map: annual_house = ((natal-1)+age) % 12 + 1  ⇒  lagnaHouse = ((1-age) mod 12) or 12. */
export function cyclicDraftAgeMap(min = 1, max = 90, status: "draft" | "approved" = "draft"): LkAgeRow[] {
  const rows: LkAgeRow[] = [];
  for (let age = min; age <= max; age++) {
    const m = (((1 - age) % 12) + 12) % 12;
    rows.push({ age, lagnaHouse: m === 0 ? 12 : m, status, source: "Standard cyclic method: annual_house = (natal_house − 1 + age) mod 12 + 1" });
  }
  return rows;
}

export type AstroKey = "settings" | "kpEvents" | "lkAgeMap" | "lkRules";
