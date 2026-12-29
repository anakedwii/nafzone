import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID post tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    const postId = new ObjectId(id);

    const action = body.action === "share" ? "share" : "like";
    const field = action === "share" ? "stats.sharesCount" : "stats.likesCount";

    await db.collection("posts").updateOne({ _id: postId }, { $inc: { [field]: 1 } });

    if (body.actorId && ObjectId.isValid(body.actorId)) {
      const [post, actor] = await Promise.all([
        db.collection("posts").findOne({ _id: postId }),
        db.collection("users").findOne({ _id: new ObjectId(body.actorId) }),
      ]);
      if (post && actor && !post.authorId.equals(actor._id)) {
        await db.collection("notifications").insertOne({
          recipientId: post.authorId,
          actorId: actor._id,
          actorSnapshot: {
            username: actor.username,
            displayName: actor.displayName,
            avatarUrl: actor.avatarUrl,
          },
          type: action,
          postId,
          message:
            action === "share"
              ? `@${actor.username} membagikan unggahanmu.`
              : `@${actor.username} menyukai unggahanmu.`,
          isRead: false,
          createdAt: new Date(),
        });
      }
    }

    const updated = await db
      .collection("posts")
      .findOne({ _id: postId }, { projection: { stats: 1 } });
    return NextResponse.json({ stats: updated?.stats });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memperbarui interaksi" },
      { status: 500 }
    );
  }
}
