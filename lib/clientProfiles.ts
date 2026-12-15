import { promises as fs } from "fs";
import path from "path";
import { getMongoClient, getDbName, hasMongo } from "./mongodb";

/**
 * Extra info kept per client (tags, private notes, family members). Separate from the
 * prescriptions so saved prescriptions are never touched. MongoDB when configured,
 * else a JSON file — same pattern as lib/prescriptions.ts.
 */

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  gender: string;
  dob: string;
  tob: string;
  place: string;
  mobile: string;
  notes: string;
}
export interface ClientProfile {
  key: string;
  tags: string[];
  notes: string;
  family: FamilyMember[];
  updatedAt: string;
}

type Doc = ClientProfile & { _id: string };
const FILE = path.join(process.cwd(), "data", "clientProfiles.json");
const empty = (key: string): ClientProfile => ({ key, tags: [], notes: "", family: [], updatedAt: "" });

async function coll() {
  const client = await getMongoClient();
  return client.db(getDbName()).collection<Doc>("clientProfiles");
}
async function readFile(): Promise<Record<string, ClientProfile>> {
  try {
    const parsed = JSON.parse(await fs.readFile(FILE, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch { return {}; }
}

export async function getClientProfile(key: string): Promise<ClientProfile> {
  if (hasMongo()) {
    const d = await (await coll()).findOne({ _id: key });
    if (!d) return empty(key);
    const { _id, ...rest } = d; void _id;
    return { ...empty(key), ...rest, key };
  }
  return { ...empty(key), ...((await readFile())[key] ?? {}), key };
}

export async function saveClientProfile(p: ClientProfile): Promise<ClientProfile> {
  const next = { ...p, updatedAt: new Date().toISOString() };
  if (hasMongo()) {
    const { key, ...rest } = next;
    await (await coll()).updateOne({ _id: key }, { $set: { ...rest, key } }, { upsert: true });
    return next;
  }
  const all = await readFile();
  all[next.key] = next;
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(all, null, 2), "utf8");
  return next;
}

/** client key → tags, for the Clients list. */
export async function allClientTags(): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  if (hasMongo()) {
    const docs = await (await coll()).find({ "tags.0": { $exists: true } }, { projection: { tags: 1 } }).toArray();
    for (const d of docs) out[d._id] = d.tags;
    return out;
  }
  for (const [k, v] of Object.entries(await readFile())) if (v.tags?.length) out[k] = v.tags;
  return out;
}
