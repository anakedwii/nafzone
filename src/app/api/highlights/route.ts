import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { uploadMediaToBucket } from "@/lib/storage";

async function ensureStarterHighlights(db: Awaited<ReturnType<typeof getDb>>, userId: ObjectId) {
  const existing = await db.collection("highlights").countDocuments({ userId });
  if (existing > 0) return;

  const user = await db.collection("users").findOne({ _id: userId });
  if (!user || user.username !== "tari.studio") return;

  const now = Date.now();
  await db.collection("highlights").insertMany([
    {
      _id: new ObjectId(),
      userId,
      title: "Kota Lama",
      coverUrl: "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?w=400&q=80",
      items: [
        {
          id: new ObjectId().toString(),
          mediaUrl: "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?w=1080&q=80",
          caption: "Lampu jalanan Kota Lama saat malam mulai turun.",
          location: "Semarang",
          createdAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
        },
        {
          id: new ObjectId().toString(),
          mediaUrl: "https://images.unsplash.com/photo-1501179691627-eeaa65ea017c?w=1080&q=80",
          caption: "Sudut arsitektur klasik favoritku untuk hunting foto.",
          location: "Jalan Braga, Bandung",
          createdAt: new Date(now - 4 * 24 * 60 * 60 * 1000),
        },
      ],
      createdAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      userId,
      title: "Kopi pagi",
      coverUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
      items: [
        {
          id: new ObjectId().toString(),
          mediaUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1080&q=80",
          caption: "Ritual latte art pagi sebelum mulai kerja di studio.",
          location: "Bandung",
          createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
        },
      ],
      createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      userId,
      title: "Nusantara",
      coverUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&q=80",
      items: [
        {
          id: new ObjectId().toString(),
          mediaUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1080&q=80",
          caption: "Tenangnya Danau Beratan saat kabut pagi.",
          location: "Bali",
          createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
        },
      ],
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      userId,
      title: "Pesisir",
      coverUrl: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=400&q=80",
      items: [
        {
          id: new ObjectId().toString(),
          mediaUrl: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=1080&q=80",
          caption: "Ombak sore dan angin laut pesisir selatan.",
          location: "Lombok",
          createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
        },
      ],
      createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
    },
  ]);
}

export async function GET(request: NextRequest) {
  try {
    const userIdStr = request.nextUrl.searchParams.get("userId");
    if (!userIdStr || !ObjectId.isValid(userIdStr)) {
      return NextResponse.json({ error: "userId tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    const userId = new ObjectId(userIdStr);
    await ensureStarterHighlights(db, userId);

    const highlights = await db
      .collection("highlights")
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ highlights });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat sorotan" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const formData = await request.formData();
    const userIdStr = String(formData.get("userId") || "");
    const title = String(formData.get("title") || "").trim();
    const caption = String(formData.get("caption") || "").trim();
    const location = String(formData.get("location") || "Nusantara").trim();
    const mediaUrlInput = String(formData.get("mediaUrl") || "").trim();
    const file = formData.get("file") as File | null;

    if (!ObjectId.isValid(userIdStr) || !title) {
      return NextResponse.json(
        { error: "userId dan judul sorotan wajib diisi." },
        { status: 400 }
      );
    }

    let mediaUrl =
      mediaUrlInput ||
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1080&q=80";

    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const uploaded = await uploadMediaToBucket({
        buffer,
        contentType: file.type || "image/jpeg",
        fileName: `highlight-${file.name || "cover.jpg"}`,
      });
      mediaUrl = uploaded.url;
    }

    const highlightDoc = {
      _id: new ObjectId(),
      userId: new ObjectId(userIdStr),
      title: title.slice(0, 20),
      coverUrl: mediaUrl,
      items: [
        {
          id: new ObjectId().toString(),
          mediaUrl,
          caption: caption || title,
          location,
          createdAt: new Date(),
        },
      ],
      createdAt: new Date(),
    };

    await db.collection("highlights").insertOne(highlightDoc);
    return NextResponse.json({ highlight: highlightDoc }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat sorotan" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID sorotan tidak valid" }, { status: 400 });
    }
    const db = await getDb();
    await db.collection("highlights").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus sorotan" },
      { status: 500 }
    );
  }
}
