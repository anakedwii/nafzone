import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed-service";
import { hashPassword, sanitizeUser, setSessionCookie } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    await ensureSeeded(db);

    const body = await request.json();
    const username = String(body.username || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._]/g, "");
    const displayName = String(body.displayName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const location = String(body.location || "Indonesia").trim();
    const bio = String(body.bio || "Baru bergabung di nafzone!").trim();

    if (!username || username.length < 3 || !displayName || !email.includes("@")) {
      return NextResponse.json(
        { error: "Username (min 3 karakter), nama lengkap, dan email valid wajib diisi." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi minimal 6 karakter." },
        { status: 400 }
      );
    }

    const exists = await db
      .collection("users")
      .findOne({ $or: [{ username }, { email }] });
    if (exists) {
      return NextResponse.json(
        { error: "Nama pengguna atau email sudah digunakan." },
        { status: 409 }
      );
    }

    const newUser = {
      _id: new ObjectId(),
      username,
      displayName,
      email,
      passwordHash: hashPassword(password),
      bio,
      avatarUrl: `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(username)}&backgroundColor=ddf5ef,e6f4f1,f5f5f2`,
      location,
      isVerified: false,
      savedPostIds: [],
      stats: { followersCount: 0, followingCount: 0, postsCount: 0 },
      createdAt: new Date(),
    };

    await db.collection("users").insertOne(newUser);
    await setSessionCookie(newUser._id.toString(), true);

    return NextResponse.json(
      { authenticated: true, user: sanitizeUser(newUser) },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mendaftar akun baru" },
      { status: 500 }
    );
  }
}
