import { Playfair_Display, Poppins } from "next/font/google";

// Fonts are scoped to the dashboard only, so the rest of the pad keeps its current look.
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-playfair", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${playfair.variable} ${poppins.variable} font-sans`}>{children}</div>;
}
