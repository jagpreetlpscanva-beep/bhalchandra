import { promises as fs } from "fs";
import path from "path";
import { getMongoClient, getDbName, hasMongo } from "./mongodb";

/**
 * Prescription consultations store. Holds patient details + generated Kundali +
 * selected remedies + gemstone for each visit. One patient (mobile) can have
 * unlimited consultations; old ones are never overwritten (append-only).
 * MongoDB when configured, else a JSON file (same pattern as bookings).
 */

export interface RemedyRow {
  planet: string;
  remedies: string[];
  notes: string;
  /** Optional admin-defined count/frequency picked per remedy (e.g. "Path"
   *  → "11"), keyed by the remedy's title. Omitted/blank when not set. */
  remedyCounts?: Record<string, string>;
}

export interface GemstonePick {
  planet: string;
  stone: string;
  weight: string;
  metal: string;
  finger: string;
  day: string;
  mantra: string;
  /** Optional pricing selection (carat × grade rate) — all optional so older records load fine. */
  carat?: string;
  grade?: string;
  rateA?: number;
  rateB?: number;
  rateC?: number;
  /** Catalog gemstone/upratna picked (id from the "gemstones" content collection) and
   *  its type, kept for reference only — NOT used to recompute price. */
  itemId?: string;
  kind?: "gemstone" | "upratna";
  /** Selected rate option's id (from that catalog item's `rates` list) — reference only. */
  rateId?: string;
  /** Snapshot of the selected rate's label + price at the moment it was chosen.
   *  Printed/saved as-is; later admin edits or deletions to the catalog rate
   *  NEVER change an already-saved prescription's price. */
  rateLabel?: string;
  price?: number;
}

/** One Anushthan (ritual) added to a prescription. */
export interface AnushthanPick {
  title: string;
  purpose: string;
  dakshina: string;
}

export interface Consultation {
  id: string;
  patientName: string;
  mobile: string;
  gender: string;
  dob: string;
  tob: string;
  place: string;
  astrologer: string;
  // Panchang / dasha lines from the pad (right column)
  mahadasha: string;
  antardasha: string;
  pratyantar: string;
  dosha: string;
  yog: string;
  kundali: unknown; // full computeKundli() JSON — lagna + every planet's house
  rows: RemedyRow[];
  gemstones: GemstonePick[];
  anushthan?: AnushthanPick[];
  notes: string;
  createdAt: string;
}

type LegacyDoc = { _id: string; items: Consultation[] };
type RxDoc = Consultation & { _id: string };
const DOC_ID = "consultations";
const FILE = path.join(process.cwd(), "data", "consultations.json");

/* MongoDB layout
   • NEW: collection "consultations" — ONE document per consultation (_id = id).
     Saving is a single insertOne, so it can't clobber other records and never hits
     MongoDB's 16 MB single-document limit as the history grows.
   • OLD: one array document { _id: "consultations", items: [...] } inside the
     "content" collection. Records already saved there are still read, and are moved
     to the new collection the first time they are edited or deleted. */
async function rxColl() {
  const client = await getMongoClient();
  return client.db(getDbName()).collection<RxDoc>("consultations");
}
async function legacyColl() {
  const client = await getMongoClient();
  return client.db(getDbName()).collection<LegacyDoc>("content");
}
const stripId = (d: RxDoc): Consultation => {
  const { _id, ...rest } = d;
  void _id;
  return rest as Consultation;
};

export async function readConsultations(): Promise<Consultation[]> {
  // Do not disguise a MongoDB outage as an empty database. Surface it to the
  // API so the user sees the real reason a consultation could not be saved.
  if (hasMongo()) {
    const [fresh, legacyDoc] = await Promise.all([
      (await rxColl()).find({}).toArray(),
      (await legacyColl()).findOne({ _id: DOC_ID }),
    ]);
    const legacy = Array.isArray(legacyDoc?.items) ? legacyDoc!.items : [];
    const seen = new Set<string>();
    const all: Consultation[] = [];
    for (const c of [...fresh.map(stripId), ...legacy]) {
      if (!c || !c.id || seen.has(c.id)) continue;
      seen.add(c.id);
      all.push(c);
    }
    return all.sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt))); // newest first
  }
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeConsultations(items: Consultation[]): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2), "utf8");
}

/** Make sure a record that still lives in the old array document exists in the new
 *  collection (and is removed from the old one). Returns it, or null if unknown. */
async function migrateLegacy(id: string): Promise<Consultation | null> {
  const legacy = await legacyColl();
  const doc = await legacy.findOne({ _id: DOC_ID });
  const found = doc?.items?.find((c) => c.id === id);
  if (!found) return null;
  await (await rxColl()).updateOne({ _id: id }, { $setOnInsert: { ...found, _id: id } }, { upsert: true });
  await legacy.updateOne({ _id: DOC_ID }, { $pull: { items: { id } } });
  return found;
}

export async function addConsultation(c: Consultation): Promise<void> {
  if (hasMongo()) {
    await (await rxColl()).insertOne({ ...c, _id: c.id });
    return;
  }
  const all = await readConsultations();
  await writeConsultations([c, ...all]); // newest first, never overwrite
}

export async function consultationsByMobile(mobile: string): Promise<Consultation[]> {
  const digits = mobile.replace(/\D/g, "").slice(-10);
  if (!digits) return [];
  return (await readConsultations()).filter((c) => c.mobile.replace(/\D/g, "").slice(-10) === digits);
}

/** Search by patient name OR mobile — across ALL saved records (any age).
 *  Name: case-insensitive, extra spaces ignored, every typed word must appear
 *  somewhere in the name (so "aarav sharma" finds "Sharma Aarav Kumar").
 *  Mobile: any 3+ digits typed match anywhere in the saved number. */
export async function searchConsultations(q: string): Promise<Consultation[]> {
  const norm = (t: string) => (t || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  const s = norm(q);
  if (!s) return [];
  const words = s.split(" ").filter(Boolean);
  const digits = q.replace(/\D/g, "");
  if (hasMongo()) {
    // DB-side filter (≤100 hits) instead of downloading every record
    const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const or: object[] = [{ $and: words.map((w) => ({ patientName: { $regex: esc(w), $options: "i" } })) }];
    if (digits.length >= 3) or.push({ mobile: { $regex: esc(digits.slice(-10)) } });
    const rows = (await (await rxColl()).find({ $or: or }).sort({ createdAt: -1 }).limit(100).toArray()).map(stripId);
    const legacy = ((await (await legacyColl()).findOne({ _id: DOC_ID }))?.items ?? []).filter((c) => {
      const name = norm(c.patientName);
      return words.every((w) => name.includes(w)) || (digits.length >= 3 && String(c.mobile || "").replace(/\D/g, "").includes(digits.slice(-10)));
    });
    const seen = new Set(rows.map((r) => r.id));
    return [...rows, ...legacy.filter((c) => !seen.has(c.id))];
  }
  return (await readConsultations()).filter((c) => {
    const name = norm(c.patientName);
    if (words.every((w) => name.includes(w))) return true;
    const mob = String(c.mobile || "").replace(/\D/g, "");
    return digits.length >= 3 && mob.includes(digits.slice(-10));
  });
}

/** IST (Asia/Kolkata) day window as ISO strings. Vercel runs in UTC, so "today" must be
 *  computed in IST explicitly or the list is empty/wrong until 5:30 AM. */
const IST_MS = 5.5 * 3600 * 1000;
const istToday = () => new Date(Date.now() + IST_MS).toISOString().slice(0, 10);
function istWindow(ymd: string): [string, string] {
  const start = new Date(`${ymd}T00:00:00+05:30`);
  return [start.toISOString(), new Date(start.getTime() + 86400000).toISOString()];
}

/** Fast path for MongoDB: the DATABASE filters by date (and the old array document is
 *  filtered server-side too), so only that day's few records travel over the network —
 *  not the whole history with every kundali JSON. */
async function mongoByWindow(startIso: string, endIso: string): Promise<Consultation[]> {
  const [fresh, legacy] = await Promise.all([
    (await rxColl()).find({ createdAt: { $gte: startIso, $lt: endIso } }).sort({ createdAt: -1 }).toArray(),
    (await legacyColl()).aggregate<{ items?: Consultation[] }>([
      { $match: { _id: DOC_ID } },
      { $project: { items: { $filter: { input: { $ifNull: ["$items", []] }, cond: { $and: [{ $gte: ["$$this.createdAt", startIso] }, { $lt: ["$$this.createdAt", endIso] }] } } } } },
    ]).toArray(),
  ]);
  const seen = new Set<string>();
  const out: Consultation[] = [];
  for (const c of [...fresh.map(stripId), ...(legacy[0]?.items ?? [])]) {
    if (c?.id && !seen.has(c.id)) { seen.add(c.id); out.push(c); }
  }
  return out.sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)));
}

/** All consultations created today (newest first). */
export async function consultationsToday(): Promise<Consultation[]> {
  if (hasMongo()) {
    const [s0, e0] = istWindow(istToday());
    return mongoByWindow(s0, e0);
  }
  const today = new Date().toDateString();
  return (await readConsultations()).filter((c) => new Date(c.createdAt).toDateString() === today);
}

export async function getConsultation(id: string): Promise<Consultation | null> {
  if (hasMongo()) {
    const d = await (await rxColl()).findOne({ _id: id });
    if (d) return stripId(d);
  }
  return (await readConsultations()).find((c) => c.id === id) ?? null;
}

/** Consultations created on a specific date (YYYY-MM-DD, IST), newest first. */
export async function consultationsByDate(date: string): Promise<Consultation[]> {
  if (hasMongo()) {
    const [s0, e0] = istWindow(date);
    return mongoByWindow(s0, e0);
  }
  const target = new Date(`${date}T00:00:00`).toDateString();
  return (await readConsultations()).filter((c) => new Date(c.createdAt).toDateString() === target);
}

/** Permanently remove a consultation. */
export async function deleteConsultation(id: string): Promise<boolean> {
  if (hasMongo()) {
    const r = await (await rxColl()).deleteOne({ _id: id });
    const l = await (await legacyColl()).updateOne({ _id: DOC_ID }, { $pull: { items: { id } } });
    return r.deletedCount > 0 || l.modifiedCount > 0;
  }
  const all = await readConsultations();
  const next = all.filter((c) => c.id !== id);
  if (next.length === all.length) return false;
  await writeConsultations(next);
  return true;
}

/** Update an existing consultation in place (used once a record has already been saved,
 *  so repeated Save/Share clicks on the same visit don't create duplicate entries). */
export async function updateConsultation(id: string, patch: Partial<Consultation>): Promise<boolean> {
  if (hasMongo()) {
    const { id: _i, createdAt: _c, ...safe } = patch as Consultation;
    void _i; void _c;
    const coll = await rxColl();
    let r = await coll.updateOne({ _id: id }, { $set: safe });
    if (r.matchedCount === 0) {
      if (!(await migrateLegacy(id))) return false;
      r = await coll.updateOne({ _id: id }, { $set: safe });
    }
    return r.matchedCount > 0;
  }
  const all = await readConsultations();
  const idx = all.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  all[idx] = { ...all[idx], ...patch, id: all[idx].id, createdAt: all[idx].createdAt };
  await writeConsultations(all);
  return true;
}
