import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getBucketInfo } from "@/lib/storage";
import { ensureSeeded } from "@/lib/seed-service";

export async function GET() {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const [users, posts, comments, follows, notifications] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("posts").countDocuments(),
      db.collection("comments").countDocuments(),
      db.collection("follows").countDocuments(),
      db.collection("notifications").countDocuments(),
    ]);

    return NextResponse.json({
      status: "ok",
      app: "Nafzone (Nusantara Connect)",
      database: {
        connected: true,
        counts: { users, posts, comments, follows, notifications },
      },
      bucket: getBucketInfo(),
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
