import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { TTL_30_DAYS_SECONDS } from "@/lib/db-operations";

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const userId = request.nextUrl.searchParams.get("userId");
    const filter =
      userId && ObjectId.isValid(userId) ? { recipientId: new ObjectId(userId) } : {};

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
