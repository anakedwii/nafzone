import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { uploadMediaToBucket } from "@/lib/storage";
import { sanitizeUser } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID pengguna tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    const userId = new ObjectId(id);

    const user = await db
      .collection("users")
      .findOne({ _id: userId }, { projection: { passwordHash: 0 } });
    if (!user) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const [posts, followerDocs, followingDocs] = await Promise.all([
      db.collection("posts").find({ authorId: userId }).sort({ createdAt: -1 }).toArray(),
      db.collection("follows").find({ followingId: userId }).toArray(),
      db.collection("follows").find({ followerId: userId }).toArray(),
    ]);

    const followerIds = followerDocs.map((f) => f.followerId);
    const followingIds = followingDocs.map((f) => f.followingId);
    const savedIds = (user.savedPostIds || []).filter((sid: unknown) =>
      ObjectId.isValid(String(sid))
    );

    const [followers, following, savedPosts] = await Promise.all([
      db
        .collection("users")
        .find({ _id: { $in: followerIds } })
        .project({ username: 1, displayName: 1, avatarUrl: 1, location: 1, isVerified: 1 })
        .toArray(),
      db
        .collection("users")
        .find({ _id: { $in: followingIds } })
        .project({ username: 1, displayName: 1, avatarUrl: 1, location: 1, isVerified: 1 })
        .toArray(),
      savedIds.length > 0
        ? db
            .collection("posts")
            .find({ _id: { $in: savedIds.map((s: unknown) => new ObjectId(String(s))) } })
            .sort({ createdAt: -1 })
            .toArray()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      user,
      posts,
      savedPosts,
      followers,
      following,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat profil" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID pengguna tidak valid" }, { status: 400 });
    }

    const db = await getDb();
    const userId = new ObjectId(id);
    const existingUser = await db.collection("users").findOne({ _id: userId });
    if (!existingUser) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const contentType = request.headers.get("content-type") || "";
    const updateFields: Record<string, unknown> = {};

    let rawUsername: string | undefined;
    let rawDisplayName: string | undefined;
    let rawBio: string | undefined;
    let rawLocation: string | undefined;
    let rawWebsite: string | undefined;
    let rawAvatarUrl: string | undefined;
    let avatarFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      if (formData.has("username")) rawUsername = String(formData.get("username") || "");
      if (formData.has("displayName")) rawDisplayName = String(formData.get("displayName") || "");
      if (formData.has("bio")) rawBio = String(formData.get("bio") || "");
      if (formData.has("location")) rawLocation = String(formData.get("location") || "");
      if (formData.has("website")) rawWebsite = String(formData.get("website") || "");
      if (formData.has("avatarUrl")) rawAvatarUrl = String(formData.get("avatarUrl") || "");
      avatarFile = formData.get("avatar") as File | null;
    } else {
      const body = await request.json();
      rawUsername = body.username;
      rawDisplayName = body.displayName;
      rawBio = body.bio;
      rawLocation = body.location;
      rawWebsite = body.website;
      rawAvatarUrl = body.avatarUrl;
    }

    if (typeof rawUsername === "string" && rawUsername.trim()) {
      const cleanedUsername = rawUsername
        .trim()
        .toLowerCase()
        .replace(/^@/, "")
        .replace(/[^a-z0-9._]/g, "");
      if (cleanedUsername.length < 3) {
        return NextResponse.json(
          { error: "Nama pengguna minimal 3 karakter (huruf, angka, titik, atau underscore)." },
          { status: 400 }
        );
      }
      if (cleanedUsername !== existingUser.username) {
        const conflict = await db.collection("users").findOne({
          username: cleanedUsername,
          _id: { $ne: userId },
        });
        if (conflict) {
          return NextResponse.json(
            { error: `Nama pengguna @${cleanedUsername} sudah dipakai akun lain.` },
            { status: 409 }
          );
        }
        updateFields.username = cleanedUsername;
      }
    }

    if (typeof rawDisplayName === "string" && rawDisplayName.trim()) {
      updateFields.displayName = rawDisplayName.trim();
    }
    if (typeof rawBio === "string") {
      updateFields.bio = rawBio.trim();
    }
    if (typeof rawLocation === "string" && rawLocation.trim()) {
      updateFields.location = rawLocation.trim();
    }
    if (typeof rawWebsite === "string") {
      updateFields.website = rawWebsite.trim();
    }

    // Upload foto profil ke Railway Bucket (atau fallback data URL jika lokal)
    if (avatarFile && avatarFile.size > 0) {
      if (avatarFile.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Ukuran foto profil maksimal 5 MB." },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(await avatarFile.arrayBuffer());
      const uploaded = await uploadMediaToBucket({
        buffer,
        contentType: avatarFile.type || "image/jpeg",
        fileName: `avatar-${existingUser.username}-${avatarFile.name || "avatar.jpg"}`,
      });
      updateFields.avatarUrl = uploaded.url;
    } else if (typeof rawAvatarUrl === "string" && rawAvatarUrl.trim()) {
      updateFields.avatarUrl = rawAvatarUrl.trim();
    }

    if (Object.keys(updateFields).length > 0) {
      await db.collection("users").updateOne({ _id: userId }, { $set: updateFields });

      // Sinkronkan Extended Reference (authorSnapshot / actorSnapshot / recentComments)
      const snapSet: Record<string, unknown> = {};
      const actorSet: Record<string, unknown> = {};
      const recentSet: Record<string, unknown> = {};

      if (updateFields.displayName) {
        snapSet["authorSnapshot.displayName"] = updateFields.displayName;
        actorSet["actorSnapshot.displayName"] = updateFields.displayName;
        recentSet["recentComments.$[cm].displayName"] = updateFields.displayName;
      }
      if (updateFields.username) {
        snapSet["authorSnapshot.username"] = updateFields.username;
        actorSet["actorSnapshot.username"] = updateFields.username;
        recentSet["recentComments.$[cm].username"] = updateFields.username;
      }
      if (updateFields.avatarUrl) {
        snapSet["authorSnapshot.avatarUrl"] = updateFields.avatarUrl;
        actorSet["actorSnapshot.avatarUrl"] = updateFields.avatarUrl;
        recentSet["recentComments.$[cm].avatarUrl"] = updateFields.avatarUrl;
      }

      if (Object.keys(snapSet).length > 0) {
        await Promise.all([
          db.collection("posts").updateMany({ authorId: userId }, { $set: snapSet }),
          db.collection("comments").updateMany({ userId }, { $set: snapSet }),
          db.collection("stories").updateMany({ authorId: userId }, { $set: snapSet }),
          db.collection("notifications").updateMany({ actorId: userId }, { $set: actorSet }),
          db
            .collection("posts")
            .updateMany(
              { "recentComments.userId": userId },
              { $set: recentSet },
              { arrayFilters: [{ "cm.userId": userId }] }
            ),
        ]);
      }
    }

    const updated = await db
      .collection("users")
      .findOne({ _id: userId }, { projection: { passwordHash: 0 } });
    return NextResponse.json({ user: updated ? sanitizeUser(updated) : null });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memperbarui profil" },
      { status: 500 }
    );
  }
}
