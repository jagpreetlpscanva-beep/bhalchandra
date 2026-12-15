import type { Metadata, Viewport } from "next";
import "./globals.css";
import { readCollection } from "@/lib/contentRepo";
import type { CollectionKey } from "@/lib/cms";
import { CollectionsProvider } from "@/lib/collectionsContext";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: { default: "Acharya Bhalchandra D Pathak | Prescription Pad", template: "%s | Acharya Bhalchandra D Pathak" },
  description: "Secure prescription pad workspace for Acharya Bhalchandra D Pathak.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#8d2525" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const keys: CollectionKey[] = [
    "planetRemedies", "anushthan", "gemstones", "miscRemedies", "remedyCounts",
    "carats", "gemGrades", "padSections", "padLabels", "remedyCategories",
  ];
  const pairs = await Promise.all(keys.map(async (key) => [key, await readCollection(key)] as const));
  const value = Object.fromEntries(pairs);
  return <html lang="en"><body><CollectionsProvider value={value}>{children}</CollectionsProvider></body></html>;
}
