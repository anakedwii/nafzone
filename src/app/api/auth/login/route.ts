import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed-service";
import {
  hashPassword,
  sanitizeUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const body = await request.json();
    const identifier = String(body.identifier || "").trim().toLowerCase().replace(/^@/, "");
    const password = String(body.password || "");
    const rememberMe = body.rememberMe !== false;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/nama pengguna dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const user = await db.collection("users").findOne({
      $or: [{ username: identifier }, { email: identifier }],
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Email/nama pengguna atau kata sandi tidak sesuai." },
        { status: 401 }
      );
    }

    // Backfill passwordHash jika akun demo lama belum memiliki hash
    if (!user.passwordHash) {
      await db
        .collection("users")
        .updateOne({ _id: user._id }, { $set: { passwordHash: hashPassword(password) } });
    }

    await setSessionCookie(user._id.toString(), rememberMe);

    return NextResponse.json({
      authenticated: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal masuk ke akun." },
      { status: 500 }
    );
  }
}
