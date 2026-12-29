import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient } from "mongodb";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

export const MONGO_URL =
  process.env.MONGO_URL ||
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27018/nafzone?replicaSet=rs0";
export const MONGO_DB_NAME = process.env.MONGO_DB_NAME || "nafzone";

export async function connectDb() {
  const client = new MongoClient(MONGO_URL, {
    serverSelectionTimeoutMS: 10000,
  });
  await client.connect();
  const db = client.db(MONGO_DB_NAME);
  return { client, db };
}
