import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { uploadMediaToBucket } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const contentType = request.headers.get("content-type") || "";

    let authorIdStr = "";
    let caption = "";
    let locationName = "Danau Beratan, Bali";
    let city = "Bali";
    let lng = 115.1668;
    let lat = -8.2752;
    let mediaUrl =
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1080&q=80";
    let mediaKey: string | null = null;
    let storageUsed: string = "external-url";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      authorIdStr = String(formData.get("authorId") || "");
      caption = String(formData.get("caption") || "").trim();
      locationName = String(formData.get("locationName") || locationName);
      city = String(formData.get("city") || city);
      lng = Number(formData.get("lng") || lng);
      lat = Number(formData.get("lat") || lat);
      const customUrl = String(formData.get("mediaUrl") || "").trim();
      if (customUrl) mediaUrl = customUrl;

      const file = formData.get("file") as File | null;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const uploaded = await uploadMediaToBucket({
          buffer,
          contentType: file.type || "image/jpeg",
          fileName: file.name || "upload.jpg",
        });
        mediaUrl = uploaded.url;
        mediaKey = uploaded.key;
        storageUsed = uploaded.storage;
      }
    } else {
      const body = await request.json();
      authorIdStr = body.authorId || "";
      caption = String(body.caption || "").trim();
      locationName = body.locationName || locationName;
      city = body.city || city;
      lng = Number(body.lng ?? lng);
      lat = Number(body.lat ?? lat);
      if (body.mediaUrl) mediaUrl = body.mediaUrl;
    }

    if (!ObjectId.isValid(authorIdStr) || !caption) {
      return NextResponse.json(
        { error: "authorId valid dan caption wajib diisi." },
        { status: 400 }
      );
    }

    const author = await db.collection("users").findOne({ _id: new ObjectId(authorIdStr) });
    if (!author) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    const extractedTags = Array.from(
      new Set(
        (caption.match(/#[a-zA-Z0-9_]+/g) || ["#nusantara"]).map((t) => t.toLowerCase())
      )
    );

    const postDoc = {
      _id: new ObjectId(),
      authorId: author._id,
      authorSnapshot: {
        username: author.username,
        displayName: author.displayName,
        avatarUrl: author.avatarUrl,
        isVerified: Boolean(author.isVerified),
      },
      caption,
      mediaUrl,
      mediaKey,
      hashtags: extractedTags,
      location: {
        name: locationName,
        city,
        geo: { type: "Point", coordinates: [lng, lat] },
      },
      stats: { likesCount: 0, commentsCount: 0, sharesCount: 0 },
      recentComments: [],
      createdAt: new Date(),
    };

    await db.collection("posts").insertOne(postDoc);
    await db
      .collection("users")
      .updateOne({ _id: author._id }, { $inc: { "stats.postsCount": 1 } });

    return NextResponse.json({ post: postDoc, storageUsed }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat unggahan" },
      { status: 500 }
    );
  }
}
