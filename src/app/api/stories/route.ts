import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { uploadMediaToBucket } from "@/lib/storage";

const STORY_TTL_24H = 24 * 60 * 60;

async function ensureStarterStories(db: Awaited<ReturnType<typeof getDb>>) {
  await db
    .collection("stories")
    .createIndex({ createdAt: 1 }, { expireAfterSeconds: STORY_TTL_24H, name: "idx_stories_ttl_24h" })
    .catch(() => {});

  const count = await db.collection("stories").countDocuments();
  if (count > 0) return;

  const users = await db.collection("users").find({}).sort({ createdAt: 1 }).limit(7).toArray();
  const storySamples = [
    { caption: "Pagi tenang di studio sebelum mulai mendesain!", image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=80", loc: "Bandung" },
    { caption: "Kabut tipis di Danau Beratan pagi ini.", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900&q=80", loc: "Bali" },
    { caption: "Eksperimen sambal matah & nasi campur lokal!", image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&q=80", loc: "Denpasar" },
    { caption: "Sketsa senja baru di Malioboro.", image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=900&q=80", loc: "Yogyakarta" },
    { caption: "Behind the scenes dokumentasi Kota Tua.", image: "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?w=900&q=80", loc: "Jakarta" },
    { caption: "Menuju pantai selatan hari ini!", image: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=900&q=80", loc: "Surabaya" },
    { caption: "Manual brew V60 biji Arabika Gayo.", image: "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=900&q=80", loc: "Yogyakarta" },
  ];

  const now = Date.now();
  const docs = users.map((u, idx) => ({
    _id: new ObjectId(),
    authorId: u._id,
    authorSnapshot: {
      username: u.username,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
    },
    caption: storySamples[idx % storySamples.length].caption,
    mediaUrl: storySamples[idx % storySamples.length].image,
    location: storySamples[idx % storySamples.length].loc,
    createdAt: new Date(now - (idx + 1) * 45 * 60 * 1000),
  }));

  if (docs.length > 0) {
    await db.collection("stories").insertMany(docs);
  }
}

export async function GET() {
  try {
    const db = await getDb();
    await ensureStarterStories(db);
    const stories = await db
      .collection("stories")
      .find({})
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();
    return NextResponse.json({ stories });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat story" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const formData = await request.formData();
    const authorIdStr = String(formData.get("authorId") || "");
    const caption = String(formData.get("caption") || "").trim();
    const location = String(formData.get("location") || "Nusantara");
    const file = formData.get("file") as File | null;

    if (!ObjectId.isValid(authorIdStr) || !caption) {
      return NextResponse.json({ error: "authorId dan caption story wajib diisi." }, { status: 400 });
    }
    const author = await db.collection("users").findOne({ _id: new ObjectId(authorIdStr) });
    if (!author) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    let mediaUrl = "https://images.unsplash.com/photo-1501179691627-eeaa65ea017c?w=900&q=80";
    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const uploaded = await uploadMediaToBucket({
        buffer,
        contentType: file.type || "image/jpeg",
        fileName: `story-${file.name || "story.jpg"}`,
      });
      mediaUrl = uploaded.url;
    }

    const storyDoc = {
      _id: new ObjectId(),
      authorId: author._id,
      authorSnapshot: {
        username: author.username,
        displayName: author.displayName,
        avatarUrl: author.avatarUrl,
      },
      caption,
      mediaUrl,
      location,
      createdAt: new Date(),
    };
    await db.collection("stories").insertOne(storyDoc);
    return NextResponse.json({ story: storyDoc }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat story" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID story tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    await db.collection("stories").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus story" },
      { status: 500 }
    );
  }
}
