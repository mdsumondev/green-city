// Green City — cached Mongoose connection (global cache pattern).
// Safe for Next.js dev hot reloads and serverless re-invocations.

import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Extend the Node.js global so the cache survives module reloads in dev.
declare global {
  // eslint-disable-next-line no-var
  var __greenCityMongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global.__greenCityMongoose ?? {
  conn: null,
  promise: null,
};
global.__greenCityMongoose = cached;

/** True when a MongoDB connection string is configured. */
export function isDbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

/**
 * Connect to MongoDB (cached). Returns the mongoose instance, or `null`
 * when no MONGODB_URI is configured (demo mode). On a connection error the
 * cached promise is cleared and the error is re-thrown so a later call can
 * retry.
 */
export async function connectDB(): Promise<typeof mongoose | null> {
  if (!MONGODB_URI) return null;
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI)
      .then((m) => m)
      .catch((err: unknown) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

/**
 * True when a live database connection is available. Returns false when
 * the app is unconfigured or the connection attempt fails.
 */
export async function hasDb(): Promise<boolean> {
  if (!isDbConfigured()) return false;
  try {
    const conn = await connectDB();
    return conn !== null && conn.connection.readyState === 1;
  } catch {
    return false;
  }
}
