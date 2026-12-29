import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { uploadMediaToBucket } from "@/lib/storage";

const STARTER_VIDEOS = [
  {
    videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    posterUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    caption: "Menikmati suasana pagi di Nusantara dengan cahaya hangat yang tenang. #nusantara #reels #bali",
    audioName: "Suara Asli · Alam Nusantara",
    location: "Danau Beratan, Bali",
    likes: 342,
    comments: 28,
    shares: 19,
  },
  {
    videoUrl: "https://samplelib.com/lib/preview/mp4/sample-5s.mp4",
    posterUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
    caption: "Perjalanan singkat akhir pekan menyusuri jalanan pegunungan. #jelajahindonesia #senja",
    audioName: "Akustik Senja · Lo-Fi Nusantara",
    location: "Gunung Bromo, Malang",
    likes: 518,
    comments: 41,
    shares: 33,
  },
  {
    videoUrl: "https://samplelib.com/lib/preview/mp4/sample-10s.mp4",
    posterUrl: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=800&q=80",
    caption: "Roadtrip santai bersama teman-teman kreator lokal! #kreatiflokal #ceritalokal",
    audioName: "Pesisir Selatan · Studio Mix",
    location: "Mandalika, Lombok",
    likes: 289,
    comments: 17,
    shares: 12,
  },
  {
    videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4",
    posterUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80",
    caption: "Behind the scenes sesi rekaman visual & seduh kopi manual pagi ini. #kopinusantara #bandung",
    audioName: "Kopi Pagi · Manual Brew Beats",
    location: "Jalan Braga, Bandung",
    likes: 412,
    comments: 35,
    shares: 24,
  },
];

async function ensureStarterReels(db: Awaited<ReturnType<typeof getDb>>) {
  // Auto-migrasi URL lama yang 403 (gtv-videos-bucket) ke video MP4 200 OK
  const brokenReels = await db
    .collection("reels")
    .find({ videoUrl: { $regex: "gtv-videos-bucket" } })
    .toArray();
  for (let i = 0; i < brokenReels.length; i++) {
    await db
      .collection("reels")
      .updateOne(
        { _id: brokenReels[i]._id },
        { $set: { videoUrl: STARTER_VIDEOS[i % STARTER_VIDEOS.length].videoUrl } }
      );
  }

  const count = await db.collection("reels").countDocuments();
  if (count > 0) return;

  const users = await db.collection("users").find({}).sort({ createdAt: 1 }).limit(6).toArray();
  if (users.length === 0) return;

  const now = Date.now();
  const docs = STARTER_VIDEOS.map((v, i) => {
    const author = users[(i + 1) % users.length];
    return {
      _id: new ObjectId(),
      authorId: author._id,
      authorSnapshot: {
        username: author.username,
        displayName: author.displayName,
        avatarUrl: author.avatarUrl,
        isVerified: Boolean(author.isVerified),
      },
      videoUrl: v.videoUrl,
      posterUrl: v.posterUrl,
      caption: v.caption,
      audioName: v.audioName,
      location: v.location,
      stats: {
        likesCount: v.likes,
        commentsCount: v.comments,
        sharesCount: v.shares,
      },
      comments: [
        {
          id: new ObjectId().toString(),
          username: users[0].username,
          avatarUrl: users[0].avatarUrl,
          text: "Keren banget videonya! Transisinya halus sekali.",
          createdAt: new Date(now - (i + 1) * 30 * 60 * 1000),
        },
      ],
      createdAt: new Date(now - (i + 1) * 2 * 60 * 60 * 1000),
    };
  });

  await db.collection("reels").insertMany(docs);
}

export async function GET() {
  try {
    const db = await getDb();
    await ensureStarterReels(db);
    const reels = await db.collection("reels").find({}).sort({ createdAt: -1 }).limit(20).toArray();
    return NextResponse.json({ reels });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat reels" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const contentType = request.headers.get("content-type") || "";

    // Aksi interaksi (like / share / comment) via JSON
    if (contentType.includes("application/json")) {
      const body = await request.json();
      const { reelId, action, userId, text } = body;
      if (!ObjectId.isValid(reelId)) {
        return NextResponse.json({ error: "reelId tidak valid" }, { status: 400 });
      }
      const rid = new ObjectId(reelId);

      if (action === "like") {
        await db.collection("reels").updateOne({ _id: rid }, { $inc: { "stats.likesCount": 1 } });
      } else if (action === "share") {
        await db.collection("reels").updateOne({ _id: rid }, { $inc: { "stats.sharesCount": 1 } });
      } else if (action === "comment" && ObjectId.isValid(userId) && text?.trim()) {
        const user = await db.collection("users").findOne({ _id: new ObjectId(userId) });
        if (user) {
          await db.collection("reels").updateOne(
            { _id: rid },
            {
              $inc: { "stats.commentsCount": 1 },
              $push: {
                comments: {
                  id: new ObjectId().toString(),
                  username: user.username,
                  avatarUrl: user.avatarUrl,
                  text: String(text).trim(),
                  createdAt: new Date(),
                },
              } as never,
            }
          );
        }
      }

      const updated = await db.collection("reels").findOne({ _id: rid });
      return NextResponse.json({ reel: updated });
    }

    // Upload Reel baru (multipart/form-data) ke Railway Bucket
    const formData = await request.formData();
    const authorIdStr = String(formData.get("authorId") || "");
    const caption = String(formData.get("caption") || "").trim();
    const audioName = String(formData.get("audioName") || "Suara Asli").trim();
    const location = String(formData.get("location") || "Indonesia").trim();
    const videoUrlInput = String(formData.get("videoUrl") || "").trim();
    const file = formData.get("file") as File | null;

    if (!ObjectId.isValid(authorIdStr) || !caption) {
      return NextResponse.json(
        { error: "authorId dan caption reel wajib diisi." },
        { status: 400 }
      );
    }

    const author = await db.collection("users").findOne({ _id: new ObjectId(authorIdStr) });
    if (!author) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    let videoUrl =
      videoUrlInput ||
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

    if (file && file.size > 0) {
      if (file.size > 25 * 1024 * 1024) {
        return NextResponse.json({ error: "Ukuran video maksimal 25 MB." }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const uploaded = await uploadMediaToBucket({
        buffer,
        contentType: file.type || "video/mp4",
        fileName: `reel-${file.name || "video.mp4"}`,
      });
      videoUrl = uploaded.url;
    }

    const reelDoc = {
      _id: new ObjectId(),
      authorId: author._id,
      authorSnapshot: {
        username: author.username,
        displayName: author.displayName,
        avatarUrl: author.avatarUrl,
        isVerified: Boolean(author.isVerified),
      },
      videoUrl,
      posterUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
      caption,
      audioName: `${audioName} · @${author.username}`,
      location,
      stats: { likesCount: 0, commentsCount: 0, sharesCount: 0 },
      comments: [],
      createdAt: new Date(),
    };

    await db.collection("reels").insertOne(reelDoc);
    return NextResponse.json({ reel: reelDoc }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memproses reel" },
      { status: 500 }
    );
  }
}
