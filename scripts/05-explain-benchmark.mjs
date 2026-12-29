/**
 * Skrip 05: Pengujian Performa Home Feed dengan .explain("executionStats")
 * Membandingkan kecepatan eksekusi & jumlah dokumen yang dipindai:
 * - SEBELUM Index (COLLSCAN + in-memory SORT)
 * - SESUDAH Compound Index { authorId: 1, createdAt: -1 } (IXSCAN)
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { connectDb } from "./_db.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function extractStages(node, acc = []) {
  if (!node || typeof node !== "object") return acc;
  if (typeof node.stage === "string") acc.push(node.stage);
  if (node.inputStage) extractStages(node.inputStage, acc);
  if (Array.isArray(node.inputStages)) {
    for (const s of node.inputStages) extractStages(s, acc);
  }
  return acc;
}

async function main() {
  const { client, db } = await connectDb();
  try {
    console.log("=== [05] Benchmark .explain('executionStats') Home Feed ===\n");

    const tari = await db.collection("users").findOne({ username: "tari.studio" });
    const followingDocs = await db
      .collection("follows")
      .find({ followerId: tari._id }, { projection: { followingId: 1 } })
      .toArray();
    const followingIds = followingDocs.map((d) => d.followingId);

    const postsCol = db.collection("posts");

    // 1. Hapus index terkait agar query melakukan COLLSCAN
    for (const idxName of ["idx_posts_author_created", "idx_posts_created_desc"]) {
      try {
        await postsCol.dropIndex(idxName);
      } catch {
        // abaikan jika belum ada
      }
    }

    const beforeRaw = await postsCol
      .find({ authorId: { $in: followingIds } })
      .sort({ createdAt: -1 })
      .limit(10)
      .explain("executionStats");

    const before = {
      nReturned: beforeRaw.executionStats.nReturned,
      executionTimeMillis: beforeRaw.executionStats.executionTimeMillis,
      totalKeysExamined: beforeRaw.executionStats.totalKeysExamined,
      totalDocsExamined: beforeRaw.executionStats.totalDocsExamined,
      stages: extractStages(beforeRaw.queryPlanner.winningPlan),
    };

    // 2. Pasang kembali compound index { authorId: 1, createdAt: -1 }
    await postsCol.createIndex({ authorId: 1, createdAt: -1 }, { name: "idx_posts_author_created" });
    await postsCol.createIndex({ createdAt: -1 }, { name: "idx_posts_created_desc" });

    const afterRaw = await postsCol
      .find({ authorId: { $in: followingIds } })
      .sort({ createdAt: -1 })
      .limit(10)
      .explain("executionStats");

    const after = {
      nReturned: afterRaw.executionStats.nReturned,
      executionTimeMillis: afterRaw.executionStats.executionTimeMillis,
      totalKeysExamined: afterRaw.executionStats.totalKeysExamined,
      totalDocsExamined: afterRaw.executionStats.totalDocsExamined,
      stages: extractStages(afterRaw.queryPlanner.winningPlan),
    };

    console.table([
      { Kondisi: "Sebelum Index (COLLSCAN)", ...before, stages: before.stages.join(" -> ") },
      { Kondisi: "Sesudah Index (IXSCAN)", ...after, stages: after.stages.join(" -> ") },
    ]);

    const docsDir = path.resolve(__dirname, "../docs");
    fs.mkdirSync(docsDir, { recursive: true });
    fs.writeFileSync(
      path.join(docsDir, "benchmark-results.json"),
      JSON.stringify(
        {
          testedAt: new Date().toISOString(),
          follower: tari.username,
          followingCount: followingIds.length,
          totalPostsInCollection: await postsCol.countDocuments(),
          beforeIndex: before,
          afterIndex: after,
        },
        null,
        2
      )
    );
    console.log("\nHasil benchmark disimpan ke docs/benchmark-results.json");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Gagal menjalankan benchmark:", err);
  process.exit(1);
});
