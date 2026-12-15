import { promises as fs } from "fs";
import path from "path";
import { getMongoClient, getDbName, hasMongo } from "../mongodb";
import type { AstroKey } from "./defaults";
import { defaultFor, sanitizeFor } from "./validate";

/**
 * Persistence for the advanced-module settings/rules. Same strategy as
 * lib/contentRepo.ts: MongoDB when MONGODB_URI is set (collection `astro_modules`,
 * one document per key), otherwise a JSON file under <project>/data/.
 */
type Doc = { _id: string; value: unknown; updatedAt: string };
const COLL = "astro_modules";
const DATA_DIR = path.join(process.cwd(), "data");

async function coll() {
  return (await getMongoClient()).db(getDbName()).collection<Doc>(COLL);
}
const file = (k: AstroKey) => path.join(DATA_DIR, `astro_${k}.json`);

export async function readAstro<T>(key: AstroKey): Promise<T> {
  try {
    if (hasMongo()) {
      const d = await (await coll()).findOne({ _id: key });
      if (d) return sanitizeFor(key, d.value) as T;
    } else {
      const raw = await fs.readFile(file(key), "utf8");
      return sanitizeFor(key, JSON.parse(raw)) as T;
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException)?.code !== "ENOENT") console.error(`[astro] read ${key} failed, using defaults:`, e);
  }
  return sanitizeFor(key, defaultFor(key)) as T;
}

export async function writeAstro(key: AstroKey, value: unknown): Promise<unknown> {
  const clean = sanitizeFor(key, value);
  if (hasMongo()) {
    await (await coll()).updateOne({ _id: key }, { $set: { value: clean, updatedAt: new Date().toISOString() } }, { upsert: true });
  } else {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(file(key), JSON.stringify(clean, null, 2), "utf8");
  }
  return clean;
}

export async function resetAstro(key: AstroKey): Promise<unknown> {
  if (hasMongo()) await (await coll()).deleteOne({ _id: key });
  else await fs.unlink(file(key)).catch(() => {});
  return sanitizeFor(key, defaultFor(key));
}
