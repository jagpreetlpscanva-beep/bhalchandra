/** Parashari (BPHS) graha drishti on whole-sign charts. Counts are inclusive (7th aspect = 7th sign from the planet). */
export type GrahaId = "Sun" | "Moon" | "Mars" | "Mercury" | "Jupiter" | "Venus" | "Saturn" | "Rahu" | "Ketu";

/** Every graha: 7th. Mars +4,8. Jupiter +5,9. Saturn +3,10. Nodes: 7th only (per spec). */
export const ASPECT_COUNTS: Record<GrahaId, number[]> = {
  Sun: [7], Moon: [7], Mercury: [7], Venus: [7], Rahu: [7], Ketu: [7],
  Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10],
};

/** Sign index (0-11) aspected by a graha standing in `sign` with the n-th aspect. */
export const aspectedSign = (sign: number, n: number) => (((sign + n - 1) % 12) + 12) % 12;

export interface Aspect { from: GrahaId; to: GrahaId | null; aspect: number; targetSign: number; targetHouse: number }

/** `positions`: sign index (0-11) per graha; `lagnaSign`: ascendant sign. Returns every aspect cast, with the
 *  graha (if any) received in the target sign. A graha does not aspect the sign it occupies. */
export function parashariAspects(positions: Partial<Record<GrahaId, number>>, lagnaSign: number): Aspect[] {
  const out: Aspect[] = [];
  for (const g of Object.keys(positions) as GrahaId[]) {
    const s = positions[g]!;
    for (const n of ASPECT_COUNTS[g]) {
      const t = aspectedSign(s, n);
      const house = (((t - lagnaSign) % 12) + 12) % 12 + 1;
      const hits = (Object.keys(positions) as GrahaId[]).filter(o => o !== g && positions[o] === t);
      if (hits.length === 0) out.push({ from: g, to: null, aspect: n, targetSign: t, targetHouse: house });
      else for (const o of hits) out.push({ from: g, to: o, aspect: n, targetSign: t, targetHouse: house });
    }
  }
  return out;
}
