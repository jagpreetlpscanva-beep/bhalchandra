"use client";

/**
 * Mobile-friendly admin for EVERYTHING on the Prescription Pad.
 * Reuses the same content API + CollectionManager as the main /admin panel, so
 * edits here show up on the pad instantly. Drag & drop reorder, enable/disable
 * and full CRUD are all provided by CollectionManager.
 */

import { useEffect, useState, type FormEvent } from "react";
import { useCollection, newId } from "@/lib/adminStore";
import {
  PLANETS,
  DEFAULT_PLANET_REMEDIES, type PlanetRemedy,
  DEFAULT_REMEDY_CATEGORIES, type RemedyCategory,
  DEFAULT_MISC_REMEDIES, type MiscRemedy,
  DEFAULT_REMEDY_COUNTS, type RemedyCountOption,
  DEFAULT_GEMSTONES, type Gemstone,
  DEFAULT_ANUSHTHAN, type Anushthan,
  DEFAULT_PAD_SECTIONS, type PadSection,
  DEFAULT_PAD_LABELS, type PadLabel,
  DEFAULT_GEM_GRADES, type GemGrade,
  DEFAULT_CARATS, type CaratOption,
} from "@/lib/cms";
import { CollectionManager, type FieldDef } from "../../components/admin/CollectionManager";
import { PlanetRemediesManager } from "../../components/admin/PlanetRemediesManager";

/* ---------------- field definitions (mirror the main admin) ---------------- */
const remedyCountFields: FieldDef[] = [
  { name: "title", label: "Count / Frequency", type: "text", placeholder: "e.g. 11 or 21" },
];
const categoryFields: FieldDef[] = [
  { name: "title", label: "Category name (Hindi)", type: "text", placeholder: "जैसे: शनि, विशेष उपाय, वास्तु" },
  { name: "enabled", label: "Show this category", type: "toggle" },
  { name: "key", label: "Key (do not change existing)", type: "text", hint: "Stable id linking remedies to this category. New category → koi unique naam (जैसे vastu)." },
];
const blankCategory = (): RemedyCategory => ({ id: newId("cat"), key: "", title: "", enabled: true });
const gemstoneFields: FieldDef[] = [
  { name: "kind", label: "Type", type: "select", options: ["gemstone", "upratna"], hint: "रत्न (gemstone) or उपरत्न (upratna)." },
  { name: "planet", label: "Planet", type: "select", options: [...PLANETS] },
  { name: "stone", label: "Stone", type: "text", placeholder: "Blue Sapphire (Neelam)" },
  { name: "weight", label: "Weight", type: "text", placeholder: "7 Ratti" },
  { name: "metal", label: "Metal", type: "text", placeholder: "Silver" },
  { name: "finger", label: "Finger", type: "text", placeholder: "Middle Finger" },
  { name: "day", label: "Day", type: "text", placeholder: "Saturday" },
  { name: "rates", label: "Rates (unlimited)", type: "rateList", optional: true, hint: "Add as many rate options as needed, e.g. 1 Ratti ₹5000, 2 Ratti ₹9500, 3 Ratti ₹14000." },
];
const anushthanFields: FieldDef[] = [
  { name: "title", label: "Anushthan (English or Hindi)", type: "text", placeholder: "Rahu Jap", hint: "English auto-shows in Hindi on the pad (Rahu Jap → राहु जाप)." },
  { name: "titleHi", label: "Hindi override", type: "text", optional: true, placeholder: "राहु जाप" },
  { name: "purpose", label: "Purpose (उद्देश्य)", type: "text", placeholder: "18,000 Jap" },
  { name: "dakshina", label: "Dakshina (दक्षिणा)", type: "text", placeholder: "₹7,000" },
];
const caratFields: FieldDef[] = [{ name: "title", label: "Carat / Ratti", type: "text", placeholder: "7" }];
const gemGradeFields: FieldDef[] = [{ name: "title", label: "Grade label", type: "text", placeholder: "A", hint: "1st grade → Rate A, 2nd → B, 3rd → C." }];
const padSectionFields: FieldDef[] = [
  { name: "title", label: "Section heading", type: "text", hint: "Drag rows to reorder. (Anushthan only uses the heading + column labels.)" },
  { name: "enabled", label: "Show this section", type: "toggle" },
  { name: "col1", label: "Column 1 label", type: "text", optional: true },
  { name: "col2", label: "Column 2 label", type: "text", optional: true },
  { name: "col3", label: "Column 3 label", type: "text", optional: true },
];
const padLabelFields: FieldDef[] = [
  { name: "title", label: "Text (as shown on pad/PDF)", type: "textarea", hint: "Edit to change this heading/label/banner line everywhere." },
  { name: "enabled", label: "Show this text", type: "toggle" },
  { name: "key", label: "Slot key (do not change)", type: "text" },
];

const blankCount = (): RemedyCountOption => ({ id: newId("count"), title: "" });
const blankGem = (): Gemstone => ({ id: newId("gem"), kind: "gemstone", planet: "Saturn", title: "New Gemstone", stone: "", weight: "", metal: "", finger: "", day: "", rates: [] });
const blankAnu = (): Anushthan => ({ id: newId("anu"), title: "", purpose: "", dakshina: "", titleHi: "" });
const blankCarat = (): CaratOption => ({ id: newId("carat"), title: "" });
const blankGrade = (): GemGrade => ({ id: newId("grade"), title: "" });
const blankSection = (): PadSection => ({ id: newId("sec"), title: "", enabled: true });
const blankLabel = (): PadLabel => ({ id: newId("lbl"), key: "", title: "", enabled: true });

type TabKey = "remedies" | "anushthan" | "gemstones" | "misc" | "layout" | "labels";
const TABS: { key: TabKey; label: string; icon: string; help: string }[] = [
  { key: "remedies", label: "Remedies", icon: "🪔", help: "ग्रह-वार उपाय जोड़ें, बदलें या हटाएं। यहाँ जो उपाय चालू (ON) हैं वही पैड पर चुनने को मिलेंगे।" },
  { key: "anushthan", label: "Anushthan", icon: "🕉️", help: "अनुष्ठान की सूची — नाम, उद्देश्य और दक्षिणा। पैड पर खोजकर जोड़े जाते हैं (PDF में ऊपर के 3 आते हैं)।" },
  { key: "gemstones", label: "Gemstones", icon: "💎", help: "रत्न / उपरत्न, उनके रेट, कैरेट और ग्रेड। रेट यहाँ बदलने पर नई प्रिस्क्रिप्शन में ही असर होगा, पुरानी सेव में नहीं।" },
  { key: "misc", label: "Counts", icon: "🔢", help: "उपाय के साथ चुनी जाने वाली संख्या (जैसे 11, 21, 108)।" },
  { key: "layout", label: "PDF Sections", icon: "📄", help: "PDF में Anushthan / उपाय / रत्न का क्रम (खींचकर बदलें) और कौन सा सेक्शन दिखे या छुपे।" },
  { key: "labels", label: "Texts", icon: "✏️", help: "पैड और PDF में दिखने वाले हेडिंग व लेबल का टेक्स्ट बदलें।" },
];

export default function PrescriptionAdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [checked, setChecked] = useState(false);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [tab, setTab] = useState<TabKey>("remedies");

  const remedies = useCollection<PlanetRemedy>("planetRemedies", DEFAULT_PLANET_REMEDIES);
  const anushthan = useCollection<Anushthan>("anushthan", DEFAULT_ANUSHTHAN);
  const gemstones = useCollection<Gemstone>("gemstones", DEFAULT_GEMSTONES);
  const misc = useCollection<MiscRemedy>("miscRemedies", DEFAULT_MISC_REMEDIES);
  const counts = useCollection<RemedyCountOption>("remedyCounts", DEFAULT_REMEDY_COUNTS);
  const carats = useCollection<CaratOption>("carats", DEFAULT_CARATS);
  const grades = useCollection<GemGrade>("gemGrades", DEFAULT_GEM_GRADES);
  const sections = useCollection<PadSection>("padSections", DEFAULT_PAD_SECTIONS);
  const labels = useCollection<PadLabel>("padLabels", DEFAULT_PAD_LABELS);
  const categories = useCollection<RemedyCategory>("remedyCategories", DEFAULT_REMEDY_CATEGORIES);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUnlocked(Boolean(d.authed)))
      .catch(() => {})
      .finally(() => setChecked(true));
  }, []);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user, password: pass }),
      });
      if (res.ok) { setUnlocked(true); setPass(""); }
      else { const d = await res.json().catch(() => ({} as { error?: string })); setError(d.error || `Login failed (HTTP ${res.status})`); }
    } catch { setError("Could not reach the server"); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    try { await fetch("/api/admin/logout", { method: "POST" }); } catch { /* ignore */ }
    setUnlocked(false); setUser(""); setPass("");
  };

  if (!checked) {
    return <main className="grid min-h-screen place-items-center bg-[#f4f5f7] text-sm font-medium text-slate-500">Checking secure session…</main>;
  }

  if (!unlocked) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#7f2222] px-4 py-6">
        <form onSubmit={signIn} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl sm:p-7">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#7f2222] text-2xl text-white">✦</div>
          <h1 className="mt-3 text-center font-serif text-xl font-bold text-ink">Prescription Pad — Admin</h1>
          <p className="mt-1 text-center text-xs text-ink/50">Pad ka saara content yahin se badlein</p>
          <label className="mt-5 block text-sm font-semibold text-ink/70">Username</label>
          <input required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus value={user} onChange={(e) => setUser(e.target.value)} className="mt-1 w-full rounded-xl border border-ink/15 px-4 py-3 text-base outline-none focus:border-[#7f2222] focus:ring-2 focus:ring-[#7f2222]/15" />
          <label className="mt-4 block text-sm font-semibold text-ink/70">Password</label>
          <div className="relative mt-1">
            <input required autoComplete="current-password" type={showPass ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} className="w-full rounded-xl border border-ink/15 px-4 py-3 pr-16 text-base outline-none focus:border-[#7f2222] focus:ring-2 focus:ring-[#7f2222]/15" />
            <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#7f2222]">{showPass ? "Hide" : "Show"}</button>
          </div>
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{error}</p>}
          <button type="submit" disabled={busy} className="mt-6 w-full rounded-xl bg-[#7f2222] py-3 text-base font-semibold text-white disabled:opacity-60">{busy ? "Signing in…" : "Sign In"}</button>
          <a href="/prescription-pad" className="mt-4 block text-center text-xs text-ink/50 hover:text-ink">← Back to Pad</a>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7]">
      {/* sticky mobile header + scrollable tabs */}
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-[#7f2222] text-white shadow-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <span className="min-w-0 truncate font-serif text-base font-bold sm:text-lg">✦ Pad Admin</span>
          <div className="flex shrink-0 gap-2">
            <a href="/prescription-pad" className="rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold">📝 Pad खोलें</a>
            <button onClick={signOut} className="rounded-lg bg-black/25 px-3 py-2 text-xs font-semibold">Logout</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-3 pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-4">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); if (typeof window !== "undefined") window.scrollTo({ top: 0 }); }}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${tab === t.key ? "bg-white text-[#7f2222]" : "bg-white/10 text-white/80"}`}
            >
              <span className="mr-1">{t.icon}</span>{t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl p-3 pb-24 sm:p-6">
        <p className="mb-4 rounded-xl border border-[#2b91d0]/25 bg-[#2b91d0]/10 px-4 py-3 text-sm leading-relaxed text-ink/75">
          <b>{TABS.find((t) => t.key === tab)?.icon} {TABS.find((t) => t.key === tab)?.label}:</b> {TABS.find((t) => t.key === tab)?.help}
          <span className="mt-1 block text-xs text-ink/50">बदलाव सेव करने के बाद पैड पर दिखते हैं।</span>
        </p>
        {tab === "remedies" && (
          <div className="space-y-4">
            <details className="rounded-xl border border-ink/12 bg-white p-3">
              <summary className="cursor-pointer select-none text-sm font-semibold text-[#8a2020]">⚙ श्रेणियाँ जोड़ें / नाम बदलें / क्रम (Categories)</summary>
              <div className="mt-3">
                <CollectionManager<RemedyCategory> label="Categories" items={categories.items} fields={categoryFields} blank={blankCategory} onChange={categories.save} onReset={categories.reset} previewHref="/prescription-pad" />
              </div>
            </details>
            <PlanetRemediesManager
              planet={{ items: remedies.items, save: remedies.save }}
              misc={{ items: misc.items, save: misc.save }}
              categories={categories.items}
            />
          </div>
        )}
        {tab === "anushthan" && (
          <CollectionManager<Anushthan> label="Anushthan" items={anushthan.items} fields={anushthanFields} blank={blankAnu} onChange={anushthan.save} onReset={anushthan.reset} previewHref="/prescription-pad" />
        )}
        {tab === "gemstones" && (
          <div className="space-y-8">
            <CollectionManager<Gemstone> label="Gemstones & Upratna" items={gemstones.items} fields={gemstoneFields} blank={blankGem} onChange={gemstones.save} onReset={gemstones.reset} previewHref="/prescription-pad" />
            <CollectionManager<CaratOption> label="Carat Options" items={carats.items} fields={caratFields} blank={blankCarat} onChange={carats.save} onReset={carats.reset} previewHref="/prescription-pad" />
            <CollectionManager<GemGrade> label="Gem Grades" items={grades.items} fields={gemGradeFields} blank={blankGrade} onChange={grades.save} onReset={grades.reset} previewHref="/prescription-pad" />
          </div>
        )}
        {tab === "misc" && (
          <div className="space-y-4">
            <CollectionManager<RemedyCountOption> label="Remedy Counts / Frequency" items={counts.items} fields={remedyCountFields} blank={blankCount} onChange={counts.save} onReset={counts.reset} previewHref="/prescription-pad" />
            <p className="rounded-xl border border-dashed border-ink/15 bg-white p-4 text-xs leading-relaxed text-ink/55">
              <b>Miscellaneous (सामान्य) remedies</b> are now managed inside the <b>Remedies</b> tab, in the
              “Miscellaneous (सामान्य)” category at the bottom of the accordion.
            </p>
          </div>
        )}
        {tab === "layout" && (
          <div className="space-y-4">
            <CollectionManager<PadSection> label="Print Sections (drag to reorder)" items={sections.items} fields={padSectionFields} blank={blankSection} onChange={sections.save} onReset={sections.reset} previewHref="/prescription-pad" />
            <p className="rounded-xl border border-dashed border-ink/15 bg-white p-4 text-xs leading-relaxed text-ink/55">
              <b>Dasha / Yog / Dosh</b> are auto-generated from each patient&rsquo;s birth chart and can be
              edited per-consultation directly on the pad — there is no separate list to manage here.
            </p>
          </div>
        )}
        {tab === "labels" && (
          <CollectionManager<PadLabel> label="Pad Text / Labels" items={labels.items} fields={padLabelFields} blank={blankLabel} onChange={labels.save} onReset={labels.reset} previewHref="/prescription-pad" />
        )}
      </main>
    </div>
  );
}
