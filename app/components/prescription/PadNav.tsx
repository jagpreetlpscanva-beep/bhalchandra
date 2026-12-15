"use client";

import type { ReactNode } from "react";

export const PAD = "/prescription-pad";
export const EYEBROW = "text-[11px] font-semibold uppercase tracking-[0.22em]";

export interface NavItem { label: string; href: string; soon?: boolean; locked?: boolean; view?: "rx" | "milan" | "birth" }
export interface NavGroup { title: string; items: NavItem[] }

/** Single source of truth for the left sidebar (prescription pad, dashboard and every astro page). */
/** Shown only while a kundali is open (pad with a kundali, client profile, or an astro page). */
export const ASTRO_GROUP: NavGroup = {
  title: "Astro Tools",
  items: [
    { label: "Chart", href: `${PAD}/chart` },
    { label: "Yog", href: `${PAD}/yog` },
    { label: "Ashtakvarg", href: `${PAD}/ashtakvarg` },
    { label: "Dasha", href: `${PAD}/dasha` },
    { label: "Muhurat Finder", href: `${PAD}/muhurat`, soon: true },
    { label: "Dosha", href: `${PAD}/dosha` },
    { label: "Jaimini", href: `${PAD}/jaimini`, soon: true },
    { label: "KP", href: `${PAD}/kp` },
  ],
};

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { label: "Dashboard", href: `${PAD}/dashboard` },
      { label: "Prescription", href: PAD, view: "rx" },
      { label: "Kundali Milan", href: `${PAD}?view=milan`, view: "milan" },
      { label: "Child Birth Kundali", href: `${PAD}?view=birth`, view: "birth" },
      { label: "Advanced Astro", href: `${PAD}/astro` },
    ],
  },
  {
    title: "Client Management",
    items: [
      { label: "Booking Page", href: `${PAD}/booking`, locked: true },
      { label: "Calendar", href: `${PAD}/calendar`, locked: true },
      { label: "Clients", href: `${PAD}/client-hub`, locked: true },
      { label: "Earnings", href: `${PAD}/earnings`, locked: true },
    ],
  },
  {
    title: "Manage",
    items: [
      { label: "Saved Kundalis", href: `${PAD}/kundalis` },
      { label: "Client Records", href: `${PAD}/clients` },
      { label: "Gemstone Catalog", href: `${PAD}/admin` },
      { label: "Panchang", href: `${PAD}/dashboard#panchang` },
      { label: "Settings", href: `${PAD}/admin` },
    ],
  },
];

/** Sidebar body. Items with a `view` switch in place when `onView` is given (inside the prescription pad). */
export function SidebarContent({ active, onNavigate, onView, astro }: { active: string; onNavigate?: () => void; onView?: (v: "rx" | "milan" | "birth") => void; astro?: boolean }) {
  const groups = astro ? [NAV_GROUPS[0], ASTRO_GROUP, ...NAV_GROUPS.slice(1)] : NAV_GROUPS;
  const signOut = async () => {
    try { await fetch("/api/admin/logout", { method: "POST" }); } catch { /* ignore */ }
    window.location.href = "/rx-login";
  };
  const cls = (on: boolean) => `flex items-center justify-between rounded-xl px-4 py-2 text-[14px] font-medium transition-colors ${on ? "bg-[#8b2222] text-white" : "text-[#f6e9dc]/90 hover:bg-white/10"}`;
  const badge = <span className="rounded-full bg-[#deb35a]/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#deb35a]">Soon</span>;
  const lock = <span aria-label="Locked" role="img" className="text-[13px] opacity-80">🔒</span>;
  const body = (n: NavItem): ReactNode => <>{n.label}{n.soon && badge}{n.locked && lock}</>;
  return (
    <div className="flex h-full flex-col bg-[#3a1210] text-[#f6e9dc]">
      <div className="px-6 pb-3 pt-6">
        <p className={`${EYEBROW} text-[#deb35a]`}>Vedic Divine Astro</p>
        <p className="mt-2 font-serif text-[24px] leading-tight text-white">Prescription Pad</p>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-3 overflow-y-auto px-4 pb-3">
        {groups.map((g) => (
          <div key={g.title}>
            <p className={`${EYEBROW} mb-1.5 px-4 text-[#deb35a]/70`}>{g.title}</p>
            <div className="space-y-1">
              {g.items.map((n) => {
                const on = n.label === active;
                if (n.view && onView) {
                  return <button key={n.label} type="button" aria-current={on ? "page" : undefined} onClick={() => { onView(n.view!); onNavigate?.(); }} className={`${cls(on)} w-full text-left`}>{body(n)}</button>;
                }
                return <a key={n.label} href={n.href} onClick={onNavigate} aria-current={on ? "page" : undefined} className={cls(on)}>{body(n)}</a>;
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="mx-4 border-t border-white/10 px-1 pb-5 pt-3">
        <a href={`${PAD}/plans`} onClick={onNavigate} className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-[#deb35a] px-4 py-2 text-[13px] font-bold text-[#2b1408] hover:bg-[#e8c070]">🔒 Purchase plan</a>
        <p className="text-[15px] font-semibold text-white">Pandit Ji</p>
        <p className="mt-1 text-sm text-[#f6e9dc]/80">Astrologer · <button onClick={signOut} className="underline-offset-2 hover:underline">Sign out</button></p>
      </div>
    </div>
  );
}

/** Slide-in menu for screens below `lg`. */
export function MobileMenu({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="rx-noprint fixed inset-0 z-[130] lg:hidden" role="presentation">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Menu" className="absolute left-0 top-0 h-full w-[290px] shadow-2xl">
        <button onClick={onClose} aria-label="Close menu" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white">✕</button>
        {children}
      </div>
    </div>
  );
}
