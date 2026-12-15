"use client";

import { DashboardShell, EYEBROW } from "../prescription/DashboardShell";
import { Card } from "./shared";
import { ChartPageView } from "./ChartPageView";
import { YogView } from "./YogView";
import { AshtakvargView } from "./AshtakvargView";
import { DashaView } from "./DashaView";
import { DoshaView } from "./DoshaView";
import { KpView } from "./KpView";
import { PlanCards } from "./PlanCards";

export const SECTIONS: Record<string, { label: string; title: string; sub: string; soon?: string; locked?: string[] }> = {
  chart: { label: "Chart", title: "Chart", sub: "Lagna, Chandra, Navamsa and Chalit kundli with full planet details." },
  yog: { label: "Yog", title: "Yog", sub: "Raja, Dhana, Mahapurusha, Chandra, Surya and other yogs found in the chart." },
  ashtakvarg: { label: "Ashtakvarg", title: "Ashtakvarg", sub: "Sarvashtakvarga, Bhinnashtakvarga, Prastara, Shodhana, Pindas and transit." },
  dasha: { label: "Dasha", title: "Dasha", sub: "Vimshottari Mahadasha, Antardasha and Pratyantar with dates." },
  dosha: { label: "Dosha", title: "Dosha", sub: "Manglik, Kaal Sarp, Pitra, Guru Chandal, Grahan, Gand Mool, Sade Sati and more." },
  kp: { label: "KP", title: "KP Astrology", sub: "Krishnamurti ayanamsa, Placidus cusps, sub-lords, significators, ruling planets and events." },
  booking: { label: "Booking Page", title: "Booking Page", sub: "Your public page with photo, services, prices and open slots.", locked: ["Your own link — clients book and pay without a message", "Services with their own price and duration", "Reschedule, cancellation and refund rules", "Coupon codes, booking QR code and Instagram story cards"] },
  calendar: { label: "Calendar", title: "Calendar", sub: "Every booking on a day, week and month calendar.", locked: ["Day, week and month view of all bookings", "Slot management and blocked days", "WhatsApp / SMS reminder before each consultation", "Video link for online consultations"] },
  "client-hub": { label: "Clients", title: "Clients", sub: "Your clients with bookings, payments and follow-ups in one place.", locked: ["Every client with booking and payment history", "Tags and follow-up reminders", "Linked with prescriptions and kundali", "Family members under one client"] },
  earnings: { label: "Earnings", title: "Earnings", sub: "Fees, payments, invoices and income reports.", locked: ["Fees and payment record for every booking", "Invoice for each consultation", "Daily and monthly income report", "Pending and refunded payments at a glance"] },
  plans: { label: "Plans", title: "Plans & Pricing", sub: "Pick a plan to unlock Client Management." },
  muhurat: { label: "Muhurat Finder", title: "Muhurat Finder", sub: "Find the right date and time for an event.", soon: "Muhurat Finder is being built. It will suggest auspicious dates for marriage, griha pravesh, vehicle purchase and more." },
  jaimini: { label: "Jaimini", title: "Jaimini Astrology", sub: "Chara Karakas, Karakamsha and Chara Dasha.", soon: "Jaimini module is being built. It will cover Chara Karakas, Karakamsha, Arudha padas and Chara Dasha." },
};

export function SectionPage({ section }: { section: string }) {
  const s = SECTIONS[section];
  return (
    <DashboardShell active={s.label} astro={!s.locked && section !== "plans"}>
      <div className="mx-auto max-w-[1120px] space-y-5">
        <div>
          <p className={`${EYEBROW} text-[#8b2222]`}>{s.locked || section === "plans" ? "Client Management" : "Astro Tools"}</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#3a1210]">{s.title}</h1>
          <p className="mt-1 text-sm text-[#3b1d12]/70">{s.sub}</p>
        </div>
        {s.locked || section === "plans" ? (
          <div className="space-y-6">
            {s.locked && (
              <div className="rounded-3xl border border-[#ecdcc9] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center gap-4">
                  <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl bg-[#3a1210] text-2xl">🔒</span>
                  <div><p className="font-serif text-2xl font-bold text-[#3a1210]">{s.title} is locked</p><p className="text-sm text-[#6b5446]">Purchase a plan below to unlock it.</p></div>
                </div>
                <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">{s.locked.map((t) => <li key={t} className="flex gap-2 rounded-xl bg-[#faf3e7] px-3 py-2"><span aria-hidden>✓</span>{t}</li>)}</ul>
              </div>
            )}
            <PlanCards />
          </div>
        ) : s.soon ? (
          <Card><div className="py-10 text-center"><p className="text-4xl">🛠️</p><p className="mt-3 font-serif text-2xl font-bold text-[#3a1210]">Coming Soon</p><p className="mx-auto mt-2 max-w-md text-sm text-ink/70">{s.soon}</p></div></Card>
        ) : section === "chart" ? <ChartPageView />
          : section === "yog" ? <YogView />
          : section === "ashtakvarg" ? <AshtakvargView />
          : section === "dasha" ? <DashaView />
          : section === "dosha" ? <DoshaView />
          : <KpView />}
      </div>
    </DashboardShell>
  );
}
