import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { getHomeFeedForUser } from "@/lib/db-operations";
import { ensureSeeded } from "@/lib/seed-service";

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const userId = request.nextUrl.searchParams.get("userId");
    const mode = request.nextUrl.searchParams.get("mode") || "following";
    const hashtag = request.nextUrl.searchParams.get("hashtag");
    const q = request.nextUrl.searchParams.get("q");

    if (mode === "following" && userId && ObjectId.isValid(userId)) {
      const posts = await getHomeFeedForUser(db, new ObjectId(userId), 10);
      return NextResponse.json({ mode: "following", count: posts.length, posts });
    }

    const filter: Record<string, unknown> = {};
    if (hashtag) {
      const tag = hashtag.startsWith("#") ? hashtag.toLowerCase() : `#${hashtag.toLowerCase()}`;
      filter.hashtags = tag;
    }
    if (q) {
      filter.$or = [
        { caption: { $regex: q, $options: "i" } },
        { "authorSnapshot.username": { $regex: q, $options: "i" } },
        { "location.name": { $regex: q, $options: "i" } },
        { hashtags: { $regex: q, $options: "i" } },
      ];
    }

    const posts = await db
      .collection("posts")
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(30)
      .toArray();

    return NextResponse.json({ mode: "explore", count: posts.length, posts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat linimasa" },
      { status: 500 }
    );
  }
}
