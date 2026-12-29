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
    if (!ObjectId.isValid(id) || !ObjectId.isValid(body.userId)) {
      return NextResponse.json({ error: "postId atau userId tidak valid" }, { status: 400 });
    }

    const db = await getDb();
    const userId = new ObjectId(body.userId);
    const user = await db.collection("users").findOne({ _id: userId });
    if (!user) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const savedList: string[] = (user.savedPostIds || []).map((x: unknown) => String(x));
    const alreadySaved = savedList.includes(id);

    await db.collection("users").updateOne(
      { _id: userId },
      alreadySaved
        ? ({ $pull: { savedPostIds: id } } as never)
        : ({ $addToSet: { savedPostIds: id } } as never)
    );

    return NextResponse.json({ saved: !alreadySaved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan unggahan" },
      { status: 500 }
    );
  }
}
