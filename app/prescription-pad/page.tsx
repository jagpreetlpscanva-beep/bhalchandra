import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";
import { PrescriptionPad, type PadInitial } from "../components/prescription/PrescriptionModule";

export const metadata: Metadata = {
  title: "Prescription Pad — Vedic Divine Astro",
  robots: { index: false, follow: false },
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function PrescriptionPadPage({ searchParams }: { searchParams: Promise<SP> }) {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!verifyToken(token)) redirect("/rx-login?next=/prescription-pad");

  // Deep links from the dashboard (all values are validated before use)
  const sp = await searchParams;
  const dob = one(sp.dob), tob = one(sp.tob), gender = one(sp.gender);
  const initial: PadInitial = {
    view: one(sp.view) === "milan" ? "milan" : one(sp.view) === "birth" ? "birth" : undefined,
    name: one(sp.name).slice(0, 80) || undefined,
    gender: ["पुरुष", "स्त्री", "अन्य"].includes(gender) ? gender : undefined,
    dob: /^\d{4}-\d{2}-\d{2}$/.test(dob) ? dob : undefined,
    tob: /^\d{2}:\d{2}$/.test(tob) ? tob : undefined,
    place: one(sp.place).slice(0, 80) || undefined,
    records: one(sp.records) === "1" || undefined,
    open: /^[\w-]{1,64}$/.test(one(sp.open)) ? one(sp.open) : undefined,
  };
  return <PrescriptionPad initial={initial} />;
}
