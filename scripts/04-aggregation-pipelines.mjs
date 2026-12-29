/**
 * Skrip 04: 4 Aggregation Pipeline Utama Nafzone (Nusantara Connect)
 * 1. Daftar 5 tagar paling trending dalam 24 jam terakhir
 * 2. Linimasa (home feed): 10 unggahan terbaru khusus dari akun yang di-follow oleh seorang pengguna
 * 3. Daftar 5 kreator dengan interaksi tertinggi (poin = like*1 + komentar*3 + share*5)
 * 4. Pencarian unggahan terbanyak (berdasarkan kreator & lokasi/kota)
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { connectDb } from "./_db.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const { client, db } = await connectDb();
  try {
    console.log("=== [04] 4 Aggregation Pipeline Nafzone ===\n");

    // 1. 5 Tagar Trending 24 Jam Terakhir
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const trendingHashtags = await db
      .collection("posts")
      .aggregate([
        { $match: { createdAt: { $gte: since24h } } },
        { $unwind: "$hashtags" },
        {
          $group: {
            _id: { $toLower: "$hashtags" },
            postCount: { $sum: 1 },
            totalLikes: { $sum: "$stats.likesCount" },
            totalComments: { $sum: "$stats.commentsCount" },
            totalShares: { $sum: "$stats.sharesCount" },
          },
        },
        {
          $addFields: {
            hashtag: "$_id",
            trendScore: {
              $add: [
                { $multiply: ["$postCount", 10] },
                "$totalLikes",
                { $multiply: ["$totalComments", 2] },
                { $multiply: ["$totalShares", 3] },
              ],
            },
          },
        },
        { $sort: { postCount: -1, trendScore: -1 } },
        { $limit: 5 },
        { $project: { _id: 0, hashtag: 1, postCount: 1, totalLikes: 1, totalComments: 1, totalShares: 1, trendScore: 1 } },
      ])
      .toArray();

    console.log("1. Top 5 Tagar Trending (24 Jam Terakhir):");
    console.table(trendingHashtags);

    // 2. Linimasa (Home Feed) — 10 unggahan terbaru dari akun yang di-follow `tari.studio`
    const tari = await db.collection("users").findOne({ username: "tari.studio" });
    const homeFeed = await db
      .collection("follows")
      .aggregate([
        { $match: { followerId: tari._id } },
        {
          $lookup: {
            from: "posts",
            localField: "followingId",
            foreignField: "authorId",
            as: "post",
          },
        },
        { $unwind: "$post" },
        { $replaceRoot: { newRoot: "$post" } },
        { $sort: { createdAt: -1 } },
        { $limit: 10 },
        {
          $project: {
            _id: 0,
            author: "$authorSnapshot.username",
            location: "$location.name",
            likes: "$stats.likesCount",
            comments: "$stats.commentsCount",
            embeddedRecentCount: { $size: "$recentComments" },
            createdAt: 1,
          },
        },
      ])
      .toArray();

    console.log("\n2. Linimasa (Home Feed) 10 Unggahan Terbaru untuk @tari.studio:");
    console.table(homeFeed);

    // 3. Top 5 Kreator dengan Interaksi Tertinggi
    const topCreators = await db
      .collection("posts")
      .aggregate([
        {
          $group: {
            _id: "$authorId",
            totalPosts: { $sum: 1 },
            totalLikes: { $sum: "$stats.likesCount" },
            totalComments: { $sum: "$stats.commentsCount" },
            totalShares: { $sum: "$stats.sharesCount" },
          },
        },
        {
          $addFields: {
            engagementPoints: {
              $add: [
                "$totalLikes",
                { $multiply: ["$totalComments", 3] },
                { $multiply: ["$totalShares", 5] },
              ],
            },
          },
        },
        { $sort: { engagementPoints: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "creator",
          },
        },
        { $unwind: "$creator" },
        {
          $project: {
            _id: 0,
            username: "$creator.username",
            displayName: "$creator.displayName",
            totalPosts: 1,
            totalLikes: 1,
            totalComments: 1,
            totalShares: 1,
            engagementPoints: 1,
          },
        },
      ])
      .toArray();

    console.log("\n3. Top 5 Kreator dengan Interaksi Tertinggi (like×1 + komen×3 + share×5):");
    console.table(topCreators);

    // 4. Pencarian Unggahan Terbanyak (per Kreator & per Kota)
    const [mostPosts] = await db
      .collection("posts")
      .aggregate([
        {
          $facet: {
            byCreator: [
              { $group: { _id: "$authorId", postCount: { $sum: 1 }, totalLikes: { $sum: "$stats.likesCount" } } },
              { $sort: { postCount: -1, totalLikes: -1 } },
              { $limit: 5 },
              { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
              { $unwind: "$user" },
              { $project: { _id: 0, username: "$user.username", displayName: "$user.displayName", postCount: 1, totalLikes: 1 } },
            ],
            byCity: [
              { $group: { _id: "$location.city", postCount: { $sum: 1 }, totalLikes: { $sum: "$stats.likesCount" } } },
              { $sort: { postCount: -1, totalLikes: -1 } },
              { $limit: 5 },
              { $project: { _id: 0, city: "$_id", postCount: 1, totalLikes: 1 } },
            ],
          },
        },
      ])
      .toArray();

    console.log("\n4A. Pencarian Unggahan Terbanyak — Berdasarkan Kreator:");
    console.table(mostPosts.byCreator);
    console.log("\n4B. Pencarian Unggahan Terbanyak — Berdasarkan Kota:");
    console.table(mostPosts.byCity);

    // Simpan hasil ke docs/aggregation-results.json untuk bahan laporan PDF
    const docsDir = path.resolve(__dirname, "../docs");
    fs.mkdirSync(docsDir, { recursive: true });
    fs.writeFileSync(
      path.join(docsDir, "aggregation-results.json"),
      JSON.stringify({ trendingHashtags, homeFeed, topCreators, mostPosts }, null, 2)
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Gagal menjalankan aggregation pipelines:", err);
  process.exit(1);
});
