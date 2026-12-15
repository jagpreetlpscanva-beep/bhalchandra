"use client";

import { useState } from "react";
import { Tabs } from "./shared";
import { ChalitView } from "./ChalitView";
import { KpView } from "./KpView";
import { LalKitabView } from "./LalKitabView";

type Mod = "chalit" | "kp" | "lalkitab";

export function AstroModules() {
  const [mod, setMod] = useState<Mod>("chalit");
  const logout = async () => { try { await fetch("/api/admin/logout", { method: "POST" }); } finally { window.location.replace("/rx-login?next=/prescription-pad/astro"); } };
  return (
    <div className="min-h-screen bg-cream pb-16">
      <header className="bg-[#8a2020] text-white shadow-md">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-3 px-4 py-3">
          <h1 className="text-lg font-extrabold">Vedic Divine Astro · Advanced Astrology</h1>
          <nav className="ml-auto flex flex-wrap items-center gap-2 text-xs font-bold">
            <a href="/prescription-pad" className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25">← Prescription pad</a>
            <a href="/prescription-pad/astro/admin" className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25">⚙ Admin</a>
            <button onClick={logout} className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25">Log out</button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1120px] space-y-4 px-3 pt-4">
        <Tabs value={mod} onChange={setMod} tabs={[["chalit", "🔆 Chalit Kundli"], ["kp", "🧭 KP Astrology"], ["lalkitab", "📕 Lal Kitab Varshphal"]]} />
        {mod === "chalit" && <ChalitView />}
        {mod === "kp" && <KpView />}
        {mod === "lalkitab" && <LalKitabView />}
      </main>
    </div>
  );
}
