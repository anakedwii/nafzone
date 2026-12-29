/**
 * Skrip 03: Uji Manipulasi Data & Keandalan Database Nafzone
 * 1. ACID Transaction pada proses Follow (uji COMMIT sukses & uji ROLLBACK saat error)
 * 2. Update 3 komentar terbaru (embedded `recentComments`) di dokumen `posts` saat komentar baru masuk
 * 3. Hapus massal post beserta komentarnya yang mengandung tagar #spam atau #judol
 */
import { ObjectId } from "mongodb";
import { connectDb } from "./_db.mjs";

async function main() {
  const { client, db } = await connectDb();
  try {
    console.log("=== [03] Uji Manipulasi Data & ACID Transaction ===\n");

    const tari = await db.collection("users").findOne({ username: "tari.studio" });
    const bayu = await db.collection("users").findOne({ username: "bayu.arsitek" });
    const nina = await db.collection("users").findOne({ username: "nina.karya" });

    if (!tari || !bayu || !nina) {
      throw new Error("Jalankan 02-seed-data.mjs terlebih dahulu.");
    }

    // Pastikan belum ada relasi follow sebelumnya agar pengujian bersih
    await db.collection("follows").deleteMany({
      followerId: tari._id,
      followingId: { $in: [bayu._id, nina._id] },
    });

    // ---------------------------------------------------------
    // A. ACID Transaction Follow — Uji ROLLBACK
    // ---------------------------------------------------------
    console.log("1A. Uji ACID Transaction Follow (Simulasi Error -> ROLLBACK):");
    const beforeRollbackTari = await db.collection("users").findOne({ _id: tari._id });
    const beforeRollbackBayu = await db.collection("users").findOne({ _id: bayu._id });

    const rollbackSession = client.startSession();
    try {
      await rollbackSession.withTransaction(async () => {
        await db.collection("follows").insertOne(
          { followerId: tari._id, followingId: bayu._id, createdAt: new Date() },
          { session: rollbackSession }
        );
        await db
          .collection("users")
          .updateOne({ _id: tari._id }, { $inc: { "stats.followingCount": 1 } }, { session: rollbackSession });
        await db
          .collection("users")
          .updateOne({ _id: bayu._id }, { $inc: { "stats.followersCount": 1 } }, { session: rollbackSession });

        // Sengaja memicu error sebelum insert notifikasi
        throw new Error("SIMULASI_ERROR_NOTIFIKASI");
      });
    } catch (e) {
      console.log(`   -> Transaksi dibatalkan sesuai harapan: ${e.message}`);
    } finally {
      await rollbackSession.endSession();
    }

    const afterRollbackFollow = await db
      .collection("follows")
      .findOne({ followerId: tari._id, followingId: bayu._id });
    const afterRollbackTari = await db.collection("users").findOne({ _id: tari._id });
    const afterRollbackBayu = await db.collection("users").findOne({ _id: bayu._id });
    console.log("   -> Verifikasi Rollback:", {
      followInserted: Boolean(afterRollbackFollow),
      tariFollowingTetap: beforeRollbackTari.stats.followingCount === afterRollbackTari.stats.followingCount,
      bayuFollowersTetap: beforeRollbackBayu.stats.followersCount === afterRollbackBayu.stats.followersCount,
    });

    // ---------------------------------------------------------
    // B. ACID Transaction Follow — Uji COMMIT Sukses
    // ---------------------------------------------------------
    console.log("\n1B. Uji ACID Transaction Follow (COMMIT Sukses):");
    const commitSession = client.startSession();
    try {
      await commitSession.withTransaction(async () => {
        const now = new Date();
        await db
          .collection("follows")
          .insertOne({ followerId: tari._id, followingId: nina._id, createdAt: now }, { session: commitSession });
        await db
          .collection("users")
          .updateOne({ _id: tari._id }, { $inc: { "stats.followingCount": 1 } }, { session: commitSession });
        await db
          .collection("users")
          .updateOne({ _id: nina._id }, { $inc: { "stats.followersCount": 1 } }, { session: commitSession });
        await db.collection("notifications").insertOne(
          {
            recipientId: nina._id,
            actorId: tari._id,
            actorSnapshot: {
              username: tari.username,
              displayName: tari.displayName,
              avatarUrl: tari.avatarUrl,
            },
            type: "follow",
            postId: null,
            message: `@${tari.username} mulai mengikuti kamu.`,
            isRead: false,
            createdAt: now,
          },
          { session: commitSession }
        );
      });
      console.log("   -> Transaksi COMMIT berhasil (follows + users stats + notifications tersimpan atomik).");
    } finally {
      await commitSession.endSession();
    }

    // ---------------------------------------------------------
    // C. Update 3 Komentar Terbaru (Embedded `recentComments`)
    // ---------------------------------------------------------
    console.log("\n2. Uji Tambah Komentar & Sinkronisasi 3 Komentar Terbaru di `posts`:");
    const samplePost = await db.collection("posts").findOne({ hashtags: { $nin: ["#spam", "#judol"] } });
    const newCommentId = new ObjectId();
    const commentNow = new Date();
    const newCommentText = "Komentar terbaru untuk uji embedded recentComments (maksimal 3)!";

    await db.collection("comments").insertOne({
      _id: newCommentId,
      postId: samplePost._id,
      userId: tari._id,
      authorSnapshot: {
        username: tari.username,
        displayName: tari.displayName,
        avatarUrl: tari.avatarUrl,
      },
      text: newCommentText,
      likesCount: 0,
      createdAt: commentNow,
    });

    await db.collection("posts").updateOne(
      { _id: samplePost._id },
      {
        $inc: { "stats.commentsCount": 1 },
        $push: {
          recentComments: {
            $each: [
              {
                commentId: newCommentId,
                userId: tari._id,
                username: tari.username,
                displayName: tari.displayName,
                avatarUrl: tari.avatarUrl,
                text: newCommentText,
                createdAt: commentNow,
              },
            ],
            $sort: { createdAt: -1 },
            $slice: 3,
          },
        },
      }
    );

    const updatedPost = await db.collection("posts").findOne({ _id: samplePost._id });
    console.log(`   -> Total komentar di post: ${updatedPost.stats.commentsCount}`);
    console.log(`   -> Jumlah embedded recentComments: ${updatedPost.recentComments.length} (terbaru di indeks 0)`);
    console.log(`   -> Komentar teratas: "${updatedPost.recentComments[0].text}" oleh @${updatedPost.recentComments[0].username}`);

    // ---------------------------------------------------------
    // D. Hapus Massal Post & Komentar Mengandung #spam / #judol
    // ---------------------------------------------------------
    console.log("\n3. Uji Hapus Massal Post & Komentar (#spam / #judol):");
    const spamFilter = { hashtags: { $in: ["#spam", "#judol"] } };
    const spamPosts = await db.collection("posts").find(spamFilter, { projection: { _id: 1, hashtags: 1 } }).toArray();
    const spamIds = spamPosts.map((p) => p._id);

    const delComments = await db.collection("comments").deleteMany({ postId: { $in: spamIds } });
    const delPosts = await db.collection("posts").deleteMany({ _id: { $in: spamIds } });

    console.log("   -> Hasil Hapus Massal:", {
      postTerdeteksi: spamIds.length,
      postTerhapus: delPosts.deletedCount,
      komentarTerkaitTerhapus: delComments.deletedCount,
    });

    console.log("\nSemua pengujian manipulasi data selesai!");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Gagal uji manipulasi data:", err);
  process.exit(1);
});
