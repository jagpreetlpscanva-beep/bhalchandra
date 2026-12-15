"use client";

import { useState } from "react";

interface Plan { id: string; name: string; price: string; per: string; tagline: string; bookings: string; features: { t: string; on: boolean }[]; badge?: string; current?: boolean }

const PLANS: Plan[] = [
  { id: "growth", name: "Growth", price: "₹1,499", per: "per month", tagline: "For a steady stream of clients", bookings: "50 bookings / month",
    features: [{ t: "Prescription pad & all astro tools", on: true }, { t: "Public booking page with services & prices", on: true }, { t: "Calendar with all bookings", on: true }, { t: "Client management", on: true }, { t: "Earnings, invoices & monthly report", on: true }, { t: "WhatsApp / SMS reminders", on: true }] },
  { id: "pro", name: "Unlimited", price: "₹2,499", per: "per month", tagline: "No limit, full toolkit", bookings: "Unlimited bookings", badge: "Best value",
    features: [{ t: "Everything in Growth", on: true }, { t: "Unlimited bookings every month", on: true }, { t: "Coupon codes & offers", on: true }, { t: "Reschedule, cancel & refund rules", on: true }, { t: "Booking QR code & Instagram story cards", on: true }, { t: "Video link for online consultation", on: true }] },
];

export function PlanCards() {
  const [msg, setMsg] = useState("");
  return (
    <section aria-label="Plans" className="space-y-4">
      <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
        {PLANS.map((p) => (
          <article key={p.id} className={`relative flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${p.badge ? "border-[#c8902c] ring-2 ring-[#deb35a]" : "border-[#ecdcc9]"}`}>
            {p.badge && <span className="absolute -top-3 left-6 rounded-full bg-[#8b2222] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{p.badge}</span>}
            <h3 className="font-serif text-2xl font-bold text-[#3a1210]">{p.name}</h3>
            <p className="mt-1 text-sm text-[#6b5446]">{p.tagline}</p>
            <p className="mt-4"><span className="font-serif text-4xl font-bold text-[#3a1210]">{p.price}</span> <span className="text-sm text-[#6b5446]">{p.per}</span></p>
            <p className="mt-1 text-sm font-bold text-[#8b2222]">{p.bookings}</p>
            <ul className="mt-4 flex-1 space-y-2 text-sm">
              {p.features.map((f) => (
                <li key={f.t} className={`flex gap-2 ${f.on ? "text-[#3b1d12]" : "text-[#3b1d12]/40 line-through"}`}><span aria-hidden>{f.on ? "✓" : "✕"}</span>{f.t}</li>
              ))}
            </ul>
            {p.current
              ? <p className="mt-5 rounded-xl bg-[#f1e6d5] px-4 py-2.5 text-center text-sm font-bold text-[#5a4538]">Your current plan</p>
              : <button type="button" onClick={() => setMsg(`${p.name} plan (${p.price}/month) — online purchase is not enabled yet. Payment will be connected soon.`)} className="mt-5 rounded-xl bg-[#8b2222] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#701c1c]">Purchase plan</button>}
          </article>
        ))}
      </div>
      {msg && <p role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{msg}</p>}
    </section>
  );
}
