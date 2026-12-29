import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { TTL_30_DAYS_SECONDS } from "@/lib/db-operations";

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const userId = request.nextUrl.searchParams.get("userId");
    const type = request.nextUrl.searchParams.get("type");
    const filter: Record<string, unknown> = {};
    if (userId && ObjectId.isValid(userId)) {
      filter.recipientId = new ObjectId(userId);
    }
    if (type && ["follow", "like", "comment", "share"].includes(type)) {
      filter.type = type;
    }

    const notifications = await db
      .collection("notifications")
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(30)
      .toArray();

    return NextResponse.json({
      ttlSeconds: TTL_30_DAYS_SECONDS,
      ttlDays: 30,
      count: notifications.length,
      notifications,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat notifikasi" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();
    if (!body.userId || !ObjectId.isValid(body.userId)) {
      return NextResponse.json({ error: "userId tidak valid" }, { status: 400 });
    }
    await db
      .collection("notifications")
      .updateMany({ recipientId: new ObjectId(body.userId), isRead: false }, { $set: { isRead: true } });
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menandai notifikasi" },
      { status: 500 }
    );
  }
}
