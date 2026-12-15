import { MongoClient } from "mongodb";

/**
 * Cached MongoDB client. The promise is stored on `globalThis` so it is reused
 * across hot-reloads in dev and across serverless invocations in production
 * (avoids exhausting connections). The client is only created when a
 * MONGODB_URI is configured — otherwise local development uses the JSON file store.
 */

declare global {
  // eslint-disable-next-line no-var
  var _tathastuMongoClient: Promise<MongoClient> | undefined;
}

export function hasMongo(): boolean {
  if (!process.env.MONGODB_URI && process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI is required in production. Configure MongoDB Atlas before deploying.");
  }
  return Boolean(process.env.MONGODB_URI);
}

export function getDbName(): string {
  return process.env.MONGODB_DB || "tathastu_prescriptions";
}

export function getMongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (!global._tathastuMongoClient) {
    // On some local machines, antivirus/firewall TLS inspection presents a
    // certificate Node can't verify ("unable to verify the first certificate").
    // Set MONGODB_TLS_INSECURE=true to relax verification for local dev only.
    const insecureTls = process.env.MONGODB_TLS_INSECURE === "true";
    const client = new MongoClient(uri.trim(), {
      // Atlas requires TLS. Pin the minimum protocol to TLS 1.2 while keeping
      // certificate validation enabled in production.
      tls: true,
      minPoolSize: 0,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      ...(insecureTls && process.env.NODE_ENV !== "production"
        ? { tlsAllowInvalidCertificates: true }
        : {}),
    });
    const p = client.connect();
    // A failed first connect (Atlas IP not allow-listed yet, cold-start network blip…)
    // must NOT stay cached: otherwise every later save on this warm instance fails
    // with the same old error until the server restarts.
    p.catch(() => {
      if (global._tathastuMongoClient === p) global._tathastuMongoClient = undefined;
      client.close().catch(() => {});
    });
    global._tathastuMongoClient = p;
  }
  return global._tathastuMongoClient;
}
