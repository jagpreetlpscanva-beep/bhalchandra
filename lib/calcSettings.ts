/** Calculation conventions stored with every kundli so a saved chart can be reproduced exactly. */
export interface CalcSettings {
  school: "parashari-bphs";
  ayanamsa: "lahiri";
  rahuMode: "mean" | "true";
  ketu: "rahu+180";
  houseSystem: "whole-sign";
  dashaYearDays: 365.25;
  aspects: "parashari";
  /** Bump when any formula changes so old snapshots can be told apart. */
  engineVersion: number;
}

export const CALC_ENGINE_VERSION = 2;

export function calcSettingsFor(rahuMode: "mean" | "true" = "mean"): CalcSettings {
  return {
    school: "parashari-bphs", ayanamsa: "lahiri", rahuMode: rahuMode === "true" ? "true" : "mean",
    ketu: "rahu+180", houseSystem: "whole-sign", dashaYearDays: 365.25, aspects: "parashari",
    engineVersion: CALC_ENGINE_VERSION,
  };
}
