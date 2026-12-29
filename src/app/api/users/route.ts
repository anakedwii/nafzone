import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed-service";

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const activeUserId = request.nextUrl.searchParams.get("activeUserId");
    const users = await db
      .collection("users")
      .find({}, { projection: { passwordHash: 0 } })
      .sort({ createdAt: 1 })
      .toArray();

    let followingIds: string[] = [];
    if (activeUserId && ObjectId.isValid(activeUserId)) {
      const follows = await db
        .collection("follows")
        .find({ followerId: new ObjectId(activeUserId) }, { projection: { followingId: 1 } })
        .toArray();
      followingIds = follows.map((f) => f.followingId.toString());
    }

    return NextResponse.json({ users, followingIds });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat pengguna" },
      { status: 500 }
    );
  }
}
