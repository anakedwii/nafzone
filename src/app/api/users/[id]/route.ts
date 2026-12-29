import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID pengguna tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    const userId = new ObjectId(id);

    const user = await db
      .collection("users")
      .findOne({ _id: userId }, { projection: { passwordHash: 0 } });
    if (!user) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const [posts, followerDocs, followingDocs] = await Promise.all([
      db.collection("posts").find({ authorId: userId }).sort({ createdAt: -1 }).toArray(),
      db.collection("follows").find({ followingId: userId }).toArray(),
      db.collection("follows").find({ followerId: userId }).toArray(),
    ]);

    const followerIds = followerDocs.map((f) => f.followerId);
    const followingIds = followingDocs.map((f) => f.followingId);
    const savedIds = (user.savedPostIds || []).filter((sid: unknown) =>
      ObjectId.isValid(String(sid))
    );

    const [followers, following, savedPosts] = await Promise.all([
      db
        .collection("users")
        .find({ _id: { $in: followerIds } })
        .project({ username: 1, displayName: 1, avatarUrl: 1, location: 1, isVerified: 1 })
        .toArray(),
      db
        .collection("users")
        .find({ _id: { $in: followingIds } })
        .project({ username: 1, displayName: 1, avatarUrl: 1, location: 1, isVerified: 1 })
        .toArray(),
      savedIds.length > 0
        ? db
            .collection("posts")
            .find({ _id: { $in: savedIds.map((s: unknown) => new ObjectId(String(s))) } })
            .sort({ createdAt: -1 })
            .toArray()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      user,
      posts,
      savedPosts,
      followers,
      following,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat profil" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID pengguna tidak valid" }, { status: 400 });
    }
    const body = await request.json();
    const updateFields: Record<string, unknown> = {};
    if (typeof body.displayName === "string" && body.displayName.trim()) {
      updateFields.displayName = body.displayName.trim();
    }
    if (typeof body.bio === "string") {
      updateFields.bio = body.bio.trim();
    }
    if (typeof body.location === "string" && body.location.trim()) {
      updateFields.location = body.location.trim();
    }

    const db = await getDb();
    const userId = new ObjectId(id);
    await db.collection("users").updateOne({ _id: userId }, { $set: updateFields });

    // Sinkronkan displayName ke authorSnapshot di posts agar konsisten
    if (updateFields.displayName) {
      await db
        .collection("posts")
        .updateMany(
          { authorId: userId },
          { $set: { "authorSnapshot.displayName": updateFields.displayName } }
        );
    }

    const updated = await db.collection("users").findOne({ _id: userId });
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memperbarui profil" },
      { status: 500 }
    );
  }
}
