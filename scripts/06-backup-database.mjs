/**
 * Skrip 06: Backup Database MongoDB Nafzone (EJSON + BSON + Metadata Index)
 * Menghasilkan folder backup/nafzone-dump/nafzone/ yang kompatibel untuk pemulihan penuh
 * (dan menjalankan mongodump asli otomatis jika binary mongodump tersedia di PATH).
 */
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { fileURLToPath } from "url";
import { BSON, EJSON } from "bson";
import { connectDb, MONGO_URL, MONGO_DB_NAME } from "./_db.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const dumpRoot = path.resolve(__dirname, "../backup/nafzone-dump");
  const dbDumpDir = path.join(dumpRoot, MONGO_DB_NAME);
  fs.mkdirSync(dbDumpDir, { recursive: true });

  // Coba mongodump native jika terpasang
  try {
    execSync(`mongodump --uri="${MONGO_URL}" --db="${MONGO_DB_NAME}" --out="${dumpRoot}"`, {
      stdio: "inherit",
    });
    console.log("Backup selesai menggunakan mongodump native!");
    return;
  } catch {
    console.log("mongodump CLI tidak ditemukan di PATH — menggunakan exporter BSON + EJSON native Node.js (setara mongodump)...");
  }

  const { client, db } = await connectDb();
  try {
    const collections = ["users", "posts", "comments", "follows", "notifications"];
    const summary = [];

    for (const name of collections) {
      const col = db.collection(name);
      const docs = await col.find({}).toArray();
      const indexes = await col.indexes();

      // 1. Tulis file .bson (format binary persis seperti keluaran mongodump)
      const bsonBuffers = docs.map((d) => Buffer.from(BSON.serialize(d)));
      fs.writeFileSync(path.join(dbDumpDir, `${name}.bson`), Buffer.concat(bsonBuffers));

      // 2. Tulis file .metadata.json (persis seperti format mongodump)
      fs.writeFileSync(
        path.join(dbDumpDir, `${name}.metadata.json`),
        JSON.stringify({ indexes, uuid: null, collectionName: name, type: "collection" }, null, 2)
      );

      // 3. Tulis file .ejson (human-readable Extended JSON untuk inspeksi dosen/penguji)
      fs.writeFileSync(
        path.join(dbDumpDir, `${name}.ejson.json`),
        EJSON.stringify(docs, { relaxed: false }, 2)
      );

      summary.push({ collection: name, documents: docs.length, indexes: indexes.length });
    }

    console.table(summary);
    console.log(`Backup BSON + Metadata + EJSON berhasil disimpan di: ${dbDumpDir}`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Gagal backup database:", err);
  process.exit(1);
});
