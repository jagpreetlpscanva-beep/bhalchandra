import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";
import { ClientProfile } from "../../../components/prescription/ClientProfile";

export const metadata: Metadata = { title: "Client Profile — Vedic Divine Astro", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const key = (Array.isArray(sp.key) ? sp.key[0] : sp.key) ?? "";
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!verifyToken(token)) redirect(`/rx-login?next=${encodeURIComponent(`/prescription-pad/clients/profile?key=${key}`)}`);
  return <ClientProfile clientKey={key} />;
}
