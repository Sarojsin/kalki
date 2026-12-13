import { MongoClient, type Db, type Document } from "mongodb";

const DB_NAME = process.env.MONGO_DB_NAME || "kalki-store";

/**
 * Mongo client is created lazily. Importing this module must never throw,
 * otherwise `next build` fails in CI where MONGO_URI is not set.
 */
type GlobalWithMongo = typeof globalThis & {
  __kalkiMongo?: Promise<MongoClient>;
};

let clientPromise: Promise<MongoClient> | null = null;

function getClientPromise(): Promise<MongoClient> {
  if (clientPromise) return clientPromise;

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI environment variable is not set");
  }

  const options = { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 };

  // Reuse the client across hot reloads in dev and across lambda invocations
  // within the same serverless instance in production.
  const g = globalThis as GlobalWithMongo;
  if (!g.__kalkiMongo) {
    const client = new MongoClient(uri, options);
    g.__kalkiMongo = client.connect().catch((error: unknown) => {
      // Never cache a rejected connection. Atlas refusing the handshake (an
      // un-whitelisted IP, or a brief outage at boot) would otherwise leave the
      // process failing instantly for its whole lifetime - even after the
      // database comes back - because the rejected promise is reused forever.
      void client.close().catch(() => {});
      g.__kalkiMongo = undefined;
      clientPromise = null;
      throw error;
    });
  }
  clientPromise = g.__kalkiMongo;
  return clientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(DB_NAME);
}

export async function getCollection<T extends Document = Document>(
  name: string
) {
  const db = await getDb();
  return db.collection<T>(name);
}
