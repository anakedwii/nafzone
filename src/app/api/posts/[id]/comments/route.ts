import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { addCommentAndSyncRecent } from "@/lib/db-operations";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID post tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    const comments = await db
      .collection("comments")
      .find({ postId: new ObjectId(id) })
      .sort({ createdAt: -1 })
      .toArray();
    return NextResponse.json({ count: comments.length, comments });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat komentar" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    if (!ObjectId.isValid(id) || !ObjectId.isValid(body.userId) || !body.text?.trim()) {
      return NextResponse.json(
        { error: "postId, userId, dan teks komentar wajib valid." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const result = await addCommentAndSyncRecent(db, {
      postId: new ObjectId(id),
      userId: new ObjectId(body.userId),
      text: body.text,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menambah komentar" },
      { status: 500 }
    );
  }
}
