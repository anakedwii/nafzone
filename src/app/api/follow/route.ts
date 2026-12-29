import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb, getMongoClient } from "@/lib/mongodb";
import {
  followUserWithTransaction,
  unfollowUserWithTransaction,
} from "@/lib/db-operations";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { followerId, followingId, simulateError } = body;

    if (!ObjectId.isValid(followerId) || !ObjectId.isValid(followingId)) {
      return NextResponse.json(
        { error: "followerId dan followingId harus ObjectId valid." },
        { status: 400 }
      );
    }

    const [client, db] = await Promise.all([getMongoClient(), getDb()]);
    const result = await followUserWithTransaction(
      client,
      db,
      new ObjectId(followerId),
      new ObjectId(followingId),
      Boolean(simulateError)
    );

    return NextResponse.json({
      success: true,
      message: "Follow berhasil disimpan melalui ACID Transaction MongoDB.",
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transaksi follow gagal";
    const isSimulated = message.includes("SIMULASI_GAGAL");
    return NextResponse.json(
      {
        success: false,
        rolledBack: isSimulated,
        error: message,
      },
      { status: isSimulated ? 200 : 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { followerId, followingId } = body;

    if (!ObjectId.isValid(followerId) || !ObjectId.isValid(followingId)) {
      return NextResponse.json(
        { error: "followerId dan followingId harus ObjectId valid." },
        { status: 400 }
      );
    }

    const [client, db] = await Promise.all([getMongoClient(), getDb()]);
    const result = await unfollowUserWithTransaction(
      client,
      db,
      new ObjectId(followerId),
      new ObjectId(followingId)
    );
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal unfollow" },
      { status: 400 }
    );
  }
}
