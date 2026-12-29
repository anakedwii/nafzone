/**
 * Skrip 01: Setup 5 Collection Utama & Index MongoDB untuk Nafzone (Nusantara Connect)
 * - users (profil + embedded stats)
 * - posts (konten + GeoJSON 2dsphere + embedded 3 recentComments)
 * - comments (riwayat komentar terpisah - referencing)
 * - follows (relasi follower/following terpisah - referencing)
 * - notifications (riwayat notifikasi + TTL Index 30 hari = 2.592.000 detik)
 */
import { connectDb } from "./_db.mjs";

const TTL_30_DAYS_SECONDS = 30 * 24 * 60 * 60; // 2.592.000 detik

async function main() {
  const { client, db } = await connectDb();
  try {
    console.log("=== [01] Setup 5 Collection & Index Nafzone ===");

    const existing = (await db.listCollections().toArray()).map((c) => c.name);
    const collections = ["users", "posts", "comments", "follows", "notifications"];

    for (const name of collections) {
      if (!existing.includes(name)) {
        await db.createCollection(name);
        console.log(`+ Collection dibuat: ${name}`);
      } else {
        console.log(`= Collection sudah ada: ${name}`);
      }
    }

    // 1. Index `users`
    await db.collection("users").createIndex({ username: 1 }, { unique: true, name: "idx_users_username_unique" });
    await db.collection("users").createIndex({ email: 1 }, { unique: true, name: "idx_users_email_unique" });

    // 2. Index `posts`
    await db.collection("posts").createIndex({ authorId: 1, createdAt: -1 }, { name: "idx_posts_author_created" });
    await db.collection("posts").createIndex({ createdAt: -1 }, { name: "idx_posts_created_desc" });
    await db.collection("posts").createIndex({ hashtags: 1, createdAt: -1 }, { name: "idx_posts_hashtags_created" });
    await db.collection("posts").createIndex({ "location.geo": "2dsphere" }, { name: "idx_posts_location_2dsphere" });

    // 3. Index `comments`
    await db.collection("comments").createIndex({ postId: 1, createdAt: -1 }, { name: "idx_comments_post_created" });
    await db.collection("comments").createIndex({ userId: 1 }, { name: "idx_comments_user" });

    // 4. Index `follows`
    await db
      .collection("follows")
      .createIndex({ followerId: 1, followingId: 1 }, { unique: true, name: "idx_follows_pair_unique" });
    await db.collection("follows").createIndex({ followingId: 1, createdAt: -1 }, { name: "idx_follows_following" });

    // 5. Index `notifications` (termasuk TTL Index 30 hari)
    await db
      .collection("notifications")
      .createIndex({ createdAt: 1 }, { expireAfterSeconds: TTL_30_DAYS_SECONDS, name: "idx_notifications_ttl_30d" });
    await db
      .collection("notifications")
      .createIndex({ recipientId: 1, createdAt: -1 }, { name: "idx_notifications_recipient_created" });

    console.log("\nDaftar Index Terpasang:");
    for (const name of collections) {
      const idxs = await db.collection(name).indexes();
      console.log(`- ${name}: ${idxs.map((i) => i.name).join(", ")}`);
    }
    console.log("\nSelesai setup schema & index.");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Gagal setup schema:", err);
  process.exit(1);
});
