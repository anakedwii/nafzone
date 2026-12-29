import { MongoClient, Db } from "mongodb";

const MONGO_URL =
  process.env.MONGO_URL ||
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27018/nafzone?replicaSet=rs0";
const MONGO_DB_NAME = process.env.MONGO_DB_NAME || "nafzone";

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function createClientPromise(): Promise<MongoClient> {
  const client = new MongoClient(MONGO_URL, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
  });
  return client.connect();
}

export function getMongoClient(): Promise<MongoClient> {
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = createClientPromise();
  }
  return global._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(MONGO_DB_NAME);
}

export function getDbName(): string {
  return MONGO_DB_NAME;
}
