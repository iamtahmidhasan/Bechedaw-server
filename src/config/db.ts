import { Db, MongoClient } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.databaseUrl!);
export let db: Db;

export async function connectDB(): Promise<Db> {
  if (!db) {
    await client.connect();
    db = client.db(env.dbName);
    console.log("Connected to MongoDB");
  }
  return db;
}
