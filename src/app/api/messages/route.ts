import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";

async function ensureStarterMessages(db: Awaited<ReturnType<typeof getDb>>) {
  const count = await db.collection("messages").countDocuments();
  if (count > 0) return;

  const users = await db.collection("users").find({}).sort({ createdAt: 1 }).limit(6).toArray();
  if (users.length < 4) return;

  const [tari, nadia, raka, maya, ardi] = users;
  const now = Date.now();
  await db.collection("messages").insertMany([
    {
      _id: new ObjectId(),
      senderId: maya._id,
      receiverId: tari._id,
      text: "Tari, ini beberapa foto dari perjalanan kemarin. Warnanya cocok banget buat referensi!",
      isRead: true,
      createdAt: new Date(now - 38 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      senderId: tari._id,
      receiverId: maya._id,
      text: "Yang ini favoritku! Boleh aku kirim behind the scenes-nya?",
      isRead: true,
      createdAt: new Date(now - 20 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      senderId: maya._id,
      receiverId: tari._id,
      text: "Boleh banget! Aku tunggu ya, terima kasih!",
      isRead: false,
      createdAt: new Date(now - 4 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      senderId: raka._id,
      receiverId: tari._id,
      text: "Sudah aku kirim resep sambal matah-nya ya, selamat mencoba!",
      isRead: false,
      createdAt: new Date(now - 24 * 60 * 1000),
    },
    {
      _id: new ObjectId(),
      senderId: nadia._id,
      receiverId: tari._id,
      text: "Besok pagi jadi hunting foto di Danau Beratan?",
      isRead: true,
      createdAt: new Date(now - 65 * 60 * 1000),
    },
    ...(ardi
      ? [
          {
            _id: new ObjectId(),
            senderId: ardi._id,
            receiverId: tari._id,
            text: "Keren banget proyek Nafzone-nya, pakai MongoDB + Railway ya?",
            isRead: true,
            createdAt: new Date(now - 140 * 60 * 1000),
          },
        ]
      : []),
  ]);
}

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    await ensureStarterMessages(db);

    const userIdStr = request.nextUrl.searchParams.get("userId");
    const peerIdStr = request.nextUrl.searchParams.get("peerId");

    if (!userIdStr || !ObjectId.isValid(userIdStr)) {
      return NextResponse.json({ error: "userId tidak valid" }, { status: 400 });
    }
    const userId = new ObjectId(userIdStr);

    // Ambil semua pesan melibatkan userId untuk membangun daftar percakapan
    const allMsgs = await db
      .collection("messages")
      .find({ $or: [{ senderId: userId }, { receiverId: userId }] })
      .sort({ createdAt: -1 })
      .toArray();

    const peerMap = new Map<
      string,
      { peerId: string; lastMessage: string; lastAt: Date; unreadCount: number }
    >();

    for (const m of allMsgs) {
      const peerObjId = m.senderId.equals(userId) ? m.receiverId : m.senderId;
      const key = peerObjId.toString();
      const existing = peerMap.get(key);
      const isUnread = m.receiverId.equals(userId) && !m.isRead;
      if (!existing) {
        peerMap.set(key, {
          peerId: key,
          lastMessage: m.text,
          lastAt: m.createdAt,
          unreadCount: isUnread ? 1 : 0,
        });
      } else if (isUnread) {
        existing.unreadCount += 1;
      }
    }

    const peerIds = Array.from(peerMap.keys()).map((id) => new ObjectId(id));
    const peerUsers = await db
      .collection("users")
      .find({ _id: { $in: peerIds } })
      .toArray();
    const userLookup = new Map(peerUsers.map((u) => [u._id.toString(), u]));

    const conversations = Array.from(peerMap.values())
      .map((c) => ({
        ...c,
        peer: userLookup.get(c.peerId) || null,
      }))
      .filter((c) => c.peer !== null);

    let thread: unknown[] = [];
    if (peerIdStr && ObjectId.isValid(peerIdStr)) {
      const peerId = new ObjectId(peerIdStr);
      thread = await db
        .collection("messages")
        .find({
          $or: [
            { senderId: userId, receiverId: peerId },
            { senderId: peerId, receiverId: userId },
          ],
        })
        .sort({ createdAt: 1 })
        .toArray();

      // Tandai terbaca
      await db
        .collection("messages")
        .updateMany(
          { senderId: peerId, receiverId: userId, isRead: false },
          { $set: { isRead: true } }
        );
    }

    return NextResponse.json({ conversations, thread });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat pesan" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();
    const { senderId, receiverId, text } = body;

    if (!ObjectId.isValid(senderId) || !ObjectId.isValid(receiverId) || !text?.trim()) {
      return NextResponse.json(
        { error: "senderId, receiverId, dan isi pesan wajib valid." },
        { status: 400 }
      );
    }

    const msgDoc = {
      _id: new ObjectId(),
      senderId: new ObjectId(senderId),
      receiverId: new ObjectId(receiverId),
      text: String(text).trim(),
      isRead: false,
      createdAt: new Date(),
    };

    await db.collection("messages").insertOne(msgDoc);
    return NextResponse.json({ message: msgDoc }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengirim pesan" },
      { status: 500 }
    );
  }
}
