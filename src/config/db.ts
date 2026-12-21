import { Db, MongoClient } from "mongodb";
import { env } from "./env.js";

export let client: MongoClient;
export let db: Db;

export async function connectDB(): Promise<Db> {
  if (db) return db;

  if (!env.databaseUrl) {
    throw new Error("DATABASE_URL is missing in environment variables");
  }

  client = new MongoClient(env.databaseUrl);
  await client.connect();
  db = client.db(env.dbName);
  console.log("Connected to MongoDB");
  return db;
}
