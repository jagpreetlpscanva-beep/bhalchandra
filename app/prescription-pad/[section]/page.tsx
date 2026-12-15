import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";
import { SectionPage } from "../../components/astro/SectionPage";

// kept here (not imported from the client component) so the server can read it
const SECTION_KEYS = ["chart", "yog", "ashtakvarg", "dasha", "dosha", "kp", "muhurat", "jaimini", "booking", "calendar", "client-hub", "earnings", "plans"];

export const metadata: Metadata = { title: "Astro Tools — Vedic Divine Astro", robots: { index: false, follow: false } };

export default async function AstroSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!SECTION_KEYS.includes(section)) notFound();
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!verifyToken(token)) redirect(`/rx-login?next=/prescription-pad/${section}`);
  return <SectionPage section={section} />;
}
