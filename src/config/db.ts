import { Db, MongoClient } from "mongodb";
import { env } from "./env.js";

let client: MongoClient | null = null;
let dbInstance: Db | null = null;

export async function connectDB(): Promise<Db> {
  if (dbInstance) {
    return dbInstance;
  }

  client = new MongoClient(env.mongoUri);
  await client.connect();
  dbInstance = client.db(env.dbName);

  return dbInstance;
}

export function getDB(): Db {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return dbInstance;
}

export async function closeDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    dbInstance = null;
  }
}

export const collections = {
  users: () => getDB().collection("users"),
  categories: () => getDB().collection("categories"),
  listings: () => getDB().collection("listings"),
  orders: () => getDB().collection("orders"),
  payments: () => getDB().collection("payments"),
  reviews: () => getDB().collection("reviews"),
  sellerApplications: () => getDB().collection("sellerApplications"),
} as const;
