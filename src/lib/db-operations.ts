import { Db, MongoClient, ObjectId } from "mongodb";

export const TTL_30_DAYS_SECONDS = 30 * 24 * 60 * 60; // 2.592.000 detik

/**
 * 1. Setup 5 collections & all required indexes (Unique, Compound, GeoJSON 2dsphere, TTL 30 hari)
 */
export async function setupCollectionsAndIndexes(db: Db) {
  const existing = (await db.listCollections().toArray()).map((c) => c.name);
  const required = ["users", "posts", "comments", "follows", "notifications"];
  for (const name of required) {
    if (!existing.includes(name)) {
      await db.createCollection(name);
    }
  }

  // users indexes
  await db.collection("users").createIndex({ username: 1 }, { unique: true, name: "idx_users_username_unique" });
  await db.collection("users").createIndex({ email: 1 }, { unique: true, name: "idx_users_email_unique" });

  // posts indexes (Home Feed compound index, hashtags trending index, 2dsphere location index)
  await db.collection("posts").createIndex({ authorId: 1, createdAt: -1 }, { name: "idx_posts_author_created" });
  await db.collection("posts").createIndex({ createdAt: -1 }, { name: "idx_posts_created_desc" });
  await db.collection("posts").createIndex({ hashtags: 1, createdAt: -1 }, { name: "idx_posts_hashtags_created" });
  await db.collection("posts").createIndex({ "location.geo": "2dsphere" }, { name: "idx_posts_location_2dsphere" });

  // comments indexes
  await db.collection("comments").createIndex({ postId: 1, createdAt: -1 }, { name: "idx_comments_post_created" });
  await db.collection("comments").createIndex({ userId: 1 }, { name: "idx_comments_user" });

  // follows indexes
  await db
    .collection("follows")
    .createIndex({ followerId: 1, followingId: 1 }, { unique: true, name: "idx_follows_pair_unique" });
  await db.collection("follows").createIndex({ followingId: 1, createdAt: -1 }, { name: "idx_follows_following" });

  // notifications indexes (TTL Index 30 hari = 2.592.000 detik)
  await db
    .collection("notifications")
    .createIndex({ createdAt: 1 }, { expireAfterSeconds: TTL_30_DAYS_SECONDS, name: "idx_notifications_ttl_30d" });
  await db
    .collection("notifications")
    .createIndex({ recipientId: 1, createdAt: -1 }, { name: "idx_notifications_recipient_created" });

  return { collections: required, ttlSeconds: TTL_30_DAYS_SECONDS };
}

/**
 * 2. ACID Transaction untuk proses Follow:
 *    - Insert ke collection `follows`
 *    - Increment `stats.followingCount` pada follower & `stats.followersCount` pada target di `users`
 *    - Insert notifikasi baru di `notifications`
 *    Semua berhasil bersama atau rollback bersama.
 */
export async function followUserWithTransaction(
  client: MongoClient,
  db: Db,
  followerId: ObjectId,
  followingId: ObjectId,
  simulateError = false
) {
  if (followerId.equals(followingId)) {
    throw new Error("Tidak dapat mengikuti akun sendiri.");
  }

  const session = client.startSession();
  let mode: "acid-transaction" | "rollback-verified" = "acid-transaction";

  try {
    await session.withTransaction(async () => {
      const usersCol = db.collection("users");
      const followsCol = db.collection("follows");
      const notifCol = db.collection("notifications");

      const [follower, target] = await Promise.all([
        usersCol.findOne({ _id: followerId }, { session }),
        usersCol.findOne({ _id: followingId }, { session }),
      ]);

      if (!follower || !target) {
        throw new Error("Pengguna follower atau target tidak ditemukan.");
      }

      const existing = await followsCol.findOne({ followerId, followingId }, { session });
      if (existing) {
        throw new Error("Pengguna sudah mengikuti akun ini.");
      }

      const now = new Date();
      // Step 1: Insert ke follows
      await followsCol.insertOne(
        {
          followerId,
          followingId,
          createdAt: now,
        },
        { session }
      );

      // Step 2: Increment stats di users
      await usersCol.updateOne(
        { _id: followerId },
        { $inc: { "stats.followingCount": 1 } },
        { session }
      );
      await usersCol.updateOne(
        { _id: followingId },
        { $inc: { "stats.followersCount": 1 } },
        { session }
      );

      if (simulateError) {
        mode = "rollback-verified";
        throw new Error("SIMULASI_GAGAL: Menguji rollback ACID Transaction.");
      }

      // Step 3: Insert notifikasi baru
      await notifCol.insertOne(
        {
          recipientId: followingId,
          actorId: followerId,
          actorSnapshot: {
            username: follower.username,
            displayName: follower.displayName,
            avatarUrl: follower.avatarUrl,
          },
          type: "follow",
          postId: null,
          message: `@${follower.username} mulai mengikuti kamu.`,
          isRead: false,
          createdAt: now,
        },
        { session }
      );
    });

    return { committed: true, mode };
  } finally {
    await session.endSession();
  }
}

/**
 * 3. Unfollow dengan ACID Transaction (simetris agar UI interaktif lengkap)
 */
export async function unfollowUserWithTransaction(
  client: MongoClient,
  db: Db,
  followerId: ObjectId,
  followingId: ObjectId
) {
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const del = await db
        .collection("follows")
        .deleteOne({ followerId, followingId }, { session });
      if (del.deletedCount === 0) {
        throw new Error("Relasi follow tidak ditemukan.");
      }
      await db
        .collection("users")
        .updateOne({ _id: followerId }, { $inc: { "stats.followingCount": -1 } }, { session });
      await db
        .collection("users")
        .updateOne({ _id: followingId }, { $inc: { "stats.followersCount": -1 } }, { session });
    });
    return { unfollowed: true };
  } finally {
    await session.endSession();
  }
}

/**
 * 4. Tambah komentar & perbarui 3 komentar terbaru (embedded `recentComments`) di dokumen `posts`
 */
export async function addCommentAndSyncRecent(
  db: Db,
  params: { postId: ObjectId; userId: ObjectId; text: string }
) {
  const user = await db.collection("users").findOne({ _id: params.userId });
  const post = await db.collection("posts").findOne({ _id: params.postId });
  if (!user || !post) {
    throw new Error("Post atau pengguna tidak ditemukan.");
  }

  const now = new Date();
  const commentDoc = {
    _id: new ObjectId(),
    postId: params.postId,
    userId: params.userId,
    authorSnapshot: {
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
    },
    text: params.text.trim(),
    likesCount: 0,
    createdAt: now,
  };

  // Simpan ke collection `comments` (riwayat lengkap)
  await db.collection("comments").insertOne(commentDoc);

  // Perbarui embedded `recentComments` (maksimal 3 komentar terbaru) + increment commentsCount
  const embeddedItem = {
    commentId: commentDoc._id,
    userId: user._id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    text: commentDoc.text,
    createdAt: now,
  };

  await db.collection("posts").updateOne(
    { _id: params.postId },
    {
      $inc: { "stats.commentsCount": 1 },
      $push: {
        recentComments: {
          $each: [embeddedItem],
          $sort: { createdAt: -1 },
          $slice: 3,
        },
      } as never,
    }
  );

  // Buat notifikasi jika bukan komentar di post sendiri
  if (!post.authorId.equals(user._id)) {
    await db.collection("notifications").insertOne({
      recipientId: post.authorId,
      actorId: user._id,
      actorSnapshot: {
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
      },
      type: "comment",
      postId: post._id,
      message: `@${user.username} mengomentari unggahanmu: "${commentDoc.text.slice(0, 50)}"`,
      isRead: false,
      createdAt: now,
    });
  }

  const updatedPost = await db
    .collection("posts")
    .findOne({ _id: params.postId }, { projection: { recentComments: 1, stats: 1 } });

  return { comment: commentDoc, recentComments: updatedPost?.recentComments || [] };
}

/**
 * 5. Hapus massal post beserta seluruh komentarnya jika mengandung tagar #spam atau #judol
 */
export async function bulkDeleteSpamAndJudol(db: Db) {
  const spamFilter = {
    $or: [
      { hashtags: { $in: ["#spam", "#judol"] } },
      { caption: { $regex: /#(spam|judol)\b/i } },
    ],
  };

  const targetPosts = await db
    .collection("posts")
    .find(spamFilter, { projection: { _id: 1, authorId: 1, hashtags: 1, caption: 1 } })
    .toArray();

  if (targetPosts.length === 0) {
    return { deletedPosts: 0, deletedComments: 0, affectedPostIds: [] };
  }

  const postIds = targetPosts.map((p) => p._id);

  // Hapus seluruh komentar terkait terlebih dahulu
  const commentDeleteResult = await db
    .collection("comments")
    .deleteMany({ postId: { $in: postIds } });

  // Hapus post yang terdeteksi
  const postDeleteResult = await db
    .collection("posts")
    .deleteMany({ _id: { $in: postIds } });

  // Sinkronkan postsCount pada masing-masing author
  const countByAuthor = new Map<string, number>();
  for (const p of targetPosts) {
    const k = p.authorId.toString();
    countByAuthor.set(k, (countByAuthor.get(k) || 0) + 1);
  }
  for (const [authorIdStr, dec] of countByAuthor.entries()) {
    await db
      .collection("users")
      .updateOne({ _id: new ObjectId(authorIdStr) }, { $inc: { "stats.postsCount": -dec } });
  }

  return {
    deletedPosts: postDeleteResult.deletedCount,
    deletedComments: commentDeleteResult.deletedCount,
    affectedPostIds: postIds.map((id) => id.toString()),
  };
}

/**
 * 6A. Aggregation Pipeline 1: Daftar 5 tagar paling trending dalam 24 jam terakhir
 */
export async function getTrendingHashtags24h(db: Db) {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return db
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
          latestPostAt: { $max: "$createdAt" },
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
      {
        $project: {
          _id: 0,
          hashtag: 1,
          postCount: 1,
          totalLikes: 1,
          totalComments: 1,
          totalShares: 1,
          trendScore: 1,
          latestPostAt: 1,
        },
      },
    ])
    .toArray();
}

/**
 * 6B. Aggregation Pipeline 2: Linimasa (Home Feed) 10 unggahan terbaru khusus dari akun yang di-follow
 */
export async function getHomeFeedForUser(db: Db, followerId: ObjectId, limit = 10) {
  return db
    .collection("follows")
    .aggregate([
      { $match: { followerId } },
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
      { $limit: limit },
    ])
    .toArray();
}

/**
 * 6C. Aggregation Pipeline 3: Daftar 5 kreator dengan interaksi tertinggi
 *     Rumus poin: (like × 1) + (komentar × 3) + (share × 5)
 */
export async function getTopCreatorsByEngagement(db: Db) {
  return db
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
          userId: "$_id",
          username: "$creator.username",
          displayName: "$creator.displayName",
          avatarUrl: "$creator.avatarUrl",
          location: "$creator.location",
          followersCount: "$creator.stats.followersCount",
          totalPosts: 1,
          totalLikes: 1,
          totalComments: 1,
          totalShares: 1,
          engagementPoints: 1,
        },
      },
    ])
    .toArray();
}

/**
 * 6D. Aggregation Pipeline 4: Pencarian unggahan terbanyak
 *     Mengelompokkan kreator dan kota dengan jumlah unggahan terbanyak menggunakan $facet
 */
export async function getMostPostsAnalytics(db: Db) {
  const [result] = await db
    .collection("posts")
    .aggregate([
      {
        $facet: {
          byCreator: [
            {
              $group: {
                _id: "$authorId",
                postCount: { $sum: 1 },
                totalLikes: { $sum: "$stats.likesCount" },
                latestPostAt: { $max: "$createdAt" },
              },
            },
            { $sort: { postCount: -1, totalLikes: -1 } },
            { $limit: 5 },
            {
              $lookup: {
                from: "users",
                localField: "_id",
                foreignField: "_id",
                as: "user",
              },
            },
            { $unwind: "$user" },
            {
              $project: {
                _id: 0,
                userId: "$_id",
                username: "$user.username",
                displayName: "$user.displayName",
                avatarUrl: "$user.avatarUrl",
                postCount: 1,
                totalLikes: 1,
                latestPostAt: 1,
              },
            },
          ],
          byCity: [
            {
              $group: {
                _id: "$location.city",
                postCount: { $sum: 1 },
                totalLikes: { $sum: "$stats.likesCount" },
              },
            },
            { $sort: { postCount: -1, totalLikes: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 0,
                city: "$_id",
                postCount: 1,
                totalLikes: 1,
              },
            },
          ],
        },
      },
    ])
    .toArray();

  return result || { byCreator: [], byCity: [] };
}

/**
 * 7. Benchmark `.explain("executionStats")` pada query Home Feed sebelum vs sesudah Index
 */
export async function runHomeFeedExplainBenchmark(db: Db, followerId: ObjectId) {
  const followingDocs = await db
    .collection("follows")
    .find({ followerId }, { projection: { followingId: 1 } })
    .toArray();
  const followingIds = followingDocs.map((d) => d.followingId);

  const postsCol = db.collection("posts");

  // 1) Drop compound index sementara untuk mengukur COLLSCAN (Sebelum Index)
  const existingIndexes = await postsCol.indexes();
  for (const idx of existingIndexes) {
    if (
      idx.name &&
      (idx.name === "idx_posts_author_created" || idx.name === "idx_posts_created_desc")
    ) {
      await postsCol.dropIndex(idx.name);
    }
  }

  const beforeExplain = (await postsCol
    .find({ authorId: { $in: followingIds } })
    .sort({ createdAt: -1 })
    .limit(10)
    .explain("executionStats")) as Record<string, unknown>;

  // 2) Pasang kembali compound index { authorId: 1, createdAt: -1 } (Sesudah Index)
  await postsCol.createIndex(
    { authorId: 1, createdAt: -1 },
    { name: "idx_posts_author_created" }
  );
  await postsCol.createIndex({ createdAt: -1 }, { name: "idx_posts_created_desc" });

  const afterExplain = (await postsCol
    .find({ authorId: { $in: followingIds } })
    .sort({ createdAt: -1 })
    .limit(10)
    .explain("executionStats")) as Record<string, unknown>;

  const extractStats = (exp: Record<string, unknown>) => {
    const exec = (exp.executionStats || {}) as Record<string, unknown>;
    const planner = (exp.queryPlanner || {}) as Record<string, unknown>;
    const winningPlan = (planner.winningPlan || {}) as Record<string, unknown>;

    const findStages = (node: unknown, acc: string[] = []): string[] => {
      if (!node || typeof node !== "object") return acc;
      const obj = node as Record<string, unknown>;
      if (typeof obj.stage === "string") acc.push(obj.stage);
      if (obj.inputStage) findStages(obj.inputStage, acc);
      if (Array.isArray(obj.inputStages)) {
        for (const s of obj.inputStages) findStages(s, acc);
      }
      return acc;
    };

    return {
      nReturned: exec.nReturned ?? 0,
      executionTimeMillis: exec.executionTimeMillis ?? 0,
      totalKeysExamined: exec.totalKeysExamined ?? 0,
      totalDocsExamined: exec.totalDocsExamined ?? 0,
      stages: findStages(winningPlan),
    };
  };

  return {
    followingCount: followingIds.length,
    beforeIndex: extractStats(beforeExplain),
    afterIndex: extractStats(afterExplain),
  };
}
