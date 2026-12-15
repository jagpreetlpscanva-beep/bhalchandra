"use client";

import { useState, type ReactNode } from "react";
import { PAD, EYEBROW, SidebarContent, MobileMenu } from "./PadNav";

export { PAD, EYEBROW };

/** Sidebar + mobile menu shared by Dashboard, Saved Kundalis, Clients and every astro page. */
export function DashboardShell({ active, astro, children }: { active: string; astro?: boolean; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  return (
    <div className="min-h-screen bg-[#faf3e7] text-[#3b1d12] lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block"><SidebarContent active={active} astro={astro} /></aside>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#3a1210] px-4 py-3 text-white lg:hidden">
        <div>
          <p className={`${EYEBROW} text-[#deb35a]`}>Vedic Divine Astro</p>
          <p className="font-serif text-lg">Prescription Pad</p>
        </div>
        <button onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu} className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 text-xl">☰</button>
      </header>
      <MobileMenu open={menu} onClose={() => setMenu(false)}><SidebarContent active={active} astro={astro} onNavigate={() => setMenu(false)} /></MobileMenu>
      <main className="min-w-0 px-4 pb-14 pt-8 sm:px-8 lg:px-10 lg:pt-10">{children}</main>
    </div>
  );
}
