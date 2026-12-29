import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import {
  bulkDeleteSpamAndJudol,
  getMostPostsAnalytics,
  getTopCreatorsByEngagement,
  getTrendingHashtags24h,
  runHomeFeedExplainBenchmark,
} from "@/lib/db-operations";
import { ensureSeeded, seedDatabase } from "@/lib/seed-service";
import { getBucketInfo, listBucketObjects } from "@/lib/storage";

export async function GET() {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const [
      usersCount,
      postsCount,
      commentsCount,
      followsCount,
      notificationsCount,
      spamCount,
      trendingHashtags,
      topCreators,
      mostPosts,
      notifIndexes,
      postIndexes,
      bucketObjects,
    ] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("posts").countDocuments(),
      db.collection("comments").countDocuments(),
      db.collection("follows").countDocuments(),
      db.collection("notifications").countDocuments(),
      db.collection("posts").countDocuments({ hashtags: { $in: ["#spam", "#judol"] } }),
      getTrendingHashtags24h(db),
      getTopCreatorsByEngagement(db),
      getMostPostsAnalytics(db),
      db.collection("notifications").indexes(),
      db.collection("posts").indexes(),
      listBucketObjects(10).catch(() => ({ configured: false, objects: [] })),
    ]);

    return NextResponse.json({
      counts: {
        users: usersCount,
        posts: postsCount,
        comments: commentsCount,
        follows: followsCount,
        notifications: notificationsCount,
        spamPosts: spamCount,
      },
      pipelines: {
        trendingHashtags,
        topCreators,
        mostPosts,
      },
      indexes: {
        posts: postIndexes,
        notifications: notifIndexes,
      },
      bucket: {
        ...getBucketInfo(),
        objects: bucketObjects.objects,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat data Lab NoSQL" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();
    const action = body.action;

    if (action === "seed") {
      const counts = await seedDatabase(db);
      return NextResponse.json({ action, success: true, counts });
    }

    if (action === "delete-spam") {
      const result = await bulkDeleteSpamAndJudol(db);
      return NextResponse.json({ action, success: true, ...result });
    }

    if (action === "benchmark") {
      let userId: ObjectId | null = null;
      if (body.userId && ObjectId.isValid(body.userId)) {
        userId = new ObjectId(body.userId);
      } else {
        const tari = await db.collection("users").findOne({ username: "tari.studio" });
        userId = tari?._id || null;
      }
      if (!userId) {
        return NextResponse.json({ error: "User benchmark tidak ditemukan" }, { status: 404 });
      }
      const benchmark = await runHomeFeedExplainBenchmark(db, userId);
      return NextResponse.json({ action, success: true, benchmark });
    }

    return NextResponse.json({ error: "Action tidak dikenali" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menjalankan aksi Lab NoSQL" },
      { status: 500 }
    );
  }
}
