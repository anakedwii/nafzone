import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed-service";
import { getSessionUserId, sanitizeUser } from "@/lib/auth";

export async function GET() {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const uid = await getSessionUserId();
    if (!uid || !ObjectId.isValid(uid)) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const user = await db.collection("users").findOne({ _id: new ObjectId(uid) });
    if (!user) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    return NextResponse.json({
      authenticated: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return NextResponse.json(
      { authenticated: false, user: null, error: err instanceof Error ? err.message : "Error" },
      { status: 500 }
    );
  }
}
