/**
 * Skrip 02: Seeding Data Simulasi (Dummy) Nafzone (Nusantara Connect)
 * Target minimal:
 * - >= 20 users (dibuat 22 users)
 * - >= 50 posts (dibuat 60 posts, termasuk 4 post #spam/#judol dan 20 post dalam 24 jam terakhir)
 * - >= 150 comments (dibuat 180 comments + sinkronisasi 3 recentComments di dokumen posts)
 * - >= 100 follows (dibuat 120 follows + sinkronisasi followersCount & followingCount)
 * - >= 100 notifications (dibuat 120 notifications)
 */
import crypto from "crypto";
import { ObjectId } from "mongodb";
import { connectDb } from "./_db.mjs";

function hashDemoPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export const SAMPLE_USERS = [
  { username: "tari.studio", displayName: "Tari Utami", city: "Bandung", bio: "Desainer ruang & penikmat kopi pagi di Bandung.", isVerified: true },
  { username: "nadia.rupa", displayName: "Nadia Kusuma", city: "Bali", bio: "Fotografer lanskap Nusantara & arsitektur tradisi.", isVerified: true },
  { username: "raka.dapur", displayName: "Raka Pratama", city: "Bali", bio: "Eksplorasi kuliner lokal & resep warisan.", isVerified: true },
  { username: "maya.senja", displayName: "Maya Lestari", city: "Yogyakarta", bio: "Ilustrator buku anak & pengumpul cerita senja.", isVerified: false },
  { username: "ardi.visual", displayName: "Ardiansyah Putra", city: "Jakarta", bio: "Videografer dokumenter kota & visual storytelling.", isVerified: true },
  { username: "laras.rantau", displayName: "Larasati Dewi", city: "Surabaya", bio: "Catatan perjalanan lintas pulau Indonesia.", isVerified: false },
  { username: "bima.seduh", displayName: "Bima Nugroho", city: "Yogyakarta", bio: "Barista manual brew & peracik biji Nusantara.", isVerified: true },
  { username: "dimas.film", displayName: "Dimas Mahendra", city: "Jakarta", bio: "Sinematografi 35mm & film pendek independen.", isVerified: true },
  { username: "sinta.tenun", displayName: "Sinta Wijayanti", city: "Lombok", bio: "Pelestari tenun ikat & kerajinan tangan.", isVerified: false },
  { username: "bagas.kode", displayName: "Bagas Prakoso", city: "Bandung", bio: "Software engineer, open-source, & NoSQL enthusiast.", isVerified: true },
  { username: "citra.baca", displayName: "Citra Maharani", city: "Malang", bio: "Ulasan buku sastra & perpustakaan sudut kota.", isVerified: false },
  { username: "fajar.gunung", displayName: "Fajar Hidayat", city: "Malang", bio: "Pendaki gunung Nusantara & konservasi alam.", isVerified: false },
  { username: "intan.keramik", displayName: "Intan Permata", city: "Bandung", bio: "Studio keramik handmade & kriya modern.", isVerified: false },
  { username: "gilang.laut", displayName: "Gilang Ramadhan", city: "Makassar", bio: "Penyelam bebas & dokumentasi terumbu karang.", isVerified: true },
  { username: "putri.batik", displayName: "Putri Anggraini", city: "Solo", bio: "Desainer batik kontemporer untuk generasi muda.", isVerified: false },
  { username: "reza.sketsa", displayName: "Reza Kurniawan", city: "Semarang", bio: "Urban sketcher bangunan bersejarah.", isVerified: false },
  { username: "hana.taman", displayName: "Hana Safitri", city: "Bogor", bio: "Botani rumahan & berkebun organik perkotaan.", isVerified: false },
  { username: "yoga.suara", displayName: "Yoga Saputra", city: "Jakarta", bio: "Produser musik akustik & rekaman lapangan.", isVerified: false },
  { username: "dewi.rempah", displayName: "Dewi Kartika", city: "Medan", bio: "Cerita rempah Sumatra & jamu modern.", isVerified: false },
  { username: "ilham.sepeda", displayName: "Ilham Fauzi", city: "Yogyakarta", bio: "Gowes lintas desa & fotografi jalanan.", isVerified: false },
  { username: "nina.karya", displayName: "Nina Oktavia", city: "Surabaya", bio: "Kurator pameran seni rupa muda.", isVerified: false },
  { username: "bayu.arsitek", displayName: "Bayu Setiawan", city: "Bali", bio: "Arsitektur tropis berkelanjutan.", isVerified: true },
];

const NUSANTARA_LOCATIONS = [
  { name: "Danau Beratan, Bali", city: "Bali", coords: [115.1668, -8.2752] },
  { name: "Denpasar, Bali", city: "Bali", coords: [115.2126, -8.6705] },
  { name: "Jalan Braga, Bandung", city: "Bandung", coords: [107.6098, -6.9175] },
  { name: "Malioboro, Yogyakarta", city: "Yogyakarta", coords: [110.3658, -7.7926] },
  { name: "Kota Tua, Jakarta", city: "Jakarta", coords: [106.8133, -6.1352] },
  { name: "Gunung Bromo, Malang", city: "Malang", coords: [112.953, -7.9425] },
  { name: "Pantai Losari, Makassar", city: "Makassar", coords: [119.4083, -5.1436] },
  { name: "Tunjungan, Surabaya", city: "Surabaya", coords: [112.7378, -7.2575] },
  { name: "Mandalika, Lombok", city: "Lombok", coords: [116.295, -8.8955] },
  { name: "Kota Lama, Semarang", city: "Semarang", coords: [110.4281, -6.9682] },
];

const POST_PHOTOS = [
  "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1080&q=80",
  "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=1080&q=80",
  "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=1080&q=80",
  "https://images.unsplash.com/photo-1501179691627-eeaa65ea017c?w=1080&q=80",
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1080&q=80",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1080&q=80",
  "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?w=1080&q=80",
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1080&q=80",
  "https://images.unsplash.com/photo-1559628233-100c798642d4?w=1080&q=80",
  "https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?w=1080&q=80",
];

const CAPTIONS = [
  "Pagi yang pelan di tepi Danau Beratan. Kabut tipis dan udara sejuk selalu berhasil menenangkan pikiran.",
  "Menyeduh kopi Arabika Gayo pagi ini dengan metode V60. Aroma rempahnya kuat sekali!",
  "Menyusuri sudut kota lama sambil memotret cahaya sore keemasan.",
  "Resep sambal matah segar buatan sendiri untuk makan siang hari ini.",
  "Warna langit senja di atas perbukitan Nusantara tidak pernah mengecewakan.",
  "Eksperimen warna baru di studio hari ini. Sederhana namun terasa hangat.",
  "Perjalanan singkat akhir pekan yang penuh cerita dan pertemuan baru.",
  "Menikmati tenangnya pagi di pasar tradisional sebelum matahari meninggi.",
  "Dokumentasi proses menenun kain tradisional yang membutuhkan ketelatenan luar biasa.",
  "Belajar merancang arsitektur database NoSQL yang cepat dan skalabel untuk media sosial!",
];

const HASHTAG_POOLS = [
  ["#nusantara", "#bali", "#fotografi"],
  ["#kopinusantara", "#manualbrew", "#pagi"],
  ["#kulinerlokal", "#resepnusantara", "#bali"],
  ["#senja", "#jelajahindonesia", "#fotografi"],
  ["#kreatiflokal", "#desain", "#bandung"],
  ["#nusantara", "#budaya", "#ceritalokal"],
  ["#kopinusantara", "#yogyakarta", "#kreatiflokal"],
  ["#teknologi", "#mongodb", "#nusantara"],
];

const COMMENT_TEXTS = [
  "Keren banget komposisinya! Warnanya tenang sekali dilihat.",
  "MasyaAllah indah banget tempatnya, jadi ingin ke sana akhir pekan ini.",
  "Mantap! Detail cahayanya dapet banget.",
  "Wah bikin lapar lihat postingan ini jam segini!",
  "Suka banget sama nuansa tenangnya, sangat estetik.",
  "Terima kasih sudah berbagi cerita inspiratif hari ini.",
  "Lokasi persisnya di sebelah mana nih? Mau mampir juga.",
  "Juara sih ini, tidak pernah gagal karyanya!",
  "Kopi favoritku juga nih, mantap seduhannya.",
  "Setuju banget, pagi yang pelan memang paling nikmat.",
];

export async function runSeed(db) {
  // Bersihkan data lama agar idempoten
  await Promise.all([
    db.collection("users").deleteMany({}),
    db.collection("posts").deleteMany({}),
    db.collection("comments").deleteMany({}),
    db.collection("follows").deleteMany({}),
    db.collection("notifications").deleteMany({}),
  ]);

  const now = Date.now();

  // 1. Insert 22 Users (password default demo: nafzone123)
  const demoPasswordHash = hashDemoPassword("nafzone123");
  const users = SAMPLE_USERS.map((u, i) => ({
    _id: new ObjectId(),
    username: u.username,
    displayName: u.displayName,
    email: `${u.username.replace(".", "_")}@nafzone.id`,
    passwordHash: demoPasswordHash,
    bio: u.bio,
    avatarUrl: `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(u.username)}&backgroundColor=ddf5ef,e6f4f1,f5f5f2`,
    location: u.city,
    isVerified: u.isVerified,
    savedPostIds: [],
    stats: {
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
    },
    createdAt: new Date(now - (45 - i) * 24 * 60 * 60 * 1000),
  }));
  await db.collection("users").insertMany(users);

  // 2. Insert 120 Follows (termasuk tari.studio mengikuti 10 kreator utama)
  const followPairs = new Set();
  const follows = [];
  const followerCounts = new Map();
  const followingCounts = new Map();

  const addFollow = (fromIdx, toIdx, hoursAgo) => {
    if (fromIdx === toIdx) return false;
    const key = `${fromIdx}->${toIdx}`;
    if (followPairs.has(key)) return false;
    followPairs.add(key);

    const follower = users[fromIdx];
    const following = users[toIdx];
    follows.push({
      _id: new ObjectId(),
      followerId: follower._id,
      followingId: following._id,
      createdAt: new Date(now - hoursAgo * 60 * 60 * 1000),
    });
    followingCounts.set(fromIdx, (followingCounts.get(fromIdx) || 0) + 1);
    followerCounts.set(toIdx, (followerCounts.get(toIdx) || 0) + 1);
    return true;
  };

  // tari.studio (index 0) mengikuti 10 kreator
  for (let t = 1; t <= 10; t++) {
    addFollow(0, t, t * 3);
  }
  // Tambah relasi follow secara deterministik sampai 120 total
  let hoursOffset = 1;
  for (let fIdx = 0; fIdx < users.length && follows.length < 120; fIdx++) {
    for (let step = 1; step <= 7 && follows.length < 120; step++) {
      const tIdx = (fIdx + step * 3) % users.length;
      addFollow(fIdx, tIdx, (hoursOffset % 240) + 1);
      hoursOffset++;
    }
  }
  await db.collection("follows").insertMany(follows);

  // 3. Insert 60 Posts (termasuk 24 post dalam 24 jam terakhir & 4 post #spam/#judol)
  const posts = [];
  const postCountByUser = new Map();

  for (let i = 0; i < 60; i++) {
    const isSpamPost = i >= 56; // 4 post terakhir mengandung #spam / #judol
    const authorIdx = i < 10 ? (i % 8) + 1 : (i * 3 + 1) % users.length;
    const author = users[authorIdx];
    const loc = NUSANTARA_LOCATIONS[i % NUSANTARA_LOCATIONS.length];

    // 24 post pertama dibuat dalam 24 jam terakhir agar Trending 24 Jam kaya data
    const hoursAgo = i < 24 ? (i + 1) * 0.85 : 26 + (i - 24) * 5.5;
    const createdAt = new Date(now - hoursAgo * 60 * 60 * 1000);

    const hashtags = isSpamPost
      ? i % 2 === 0
        ? ["#spam", "#promo"]
        : ["#judol", "#slotgacor"]
      : HASHTAG_POOLS[i % HASHTAG_POOLS.length];

    const caption = isSpamPost
      ? i % 2 === 0
        ? "Promo cepat klik tautan tidak resmi sekarang juga! #spam #promo"
        : "Daftar situs terlarang bonus harian di sini #judol #slotgacor"
      : `${CAPTIONS[i % CAPTIONS.length]} ${hashtags.join(" ")}`;

    const likesCount = isSpamPost ? 2 : 45 + ((i * 37) % 480);
    const sharesCount = isSpamPost ? 0 : 4 + ((i * 13) % 65);

    posts.push({
      _id: new ObjectId(),
      authorId: author._id,
      authorSnapshot: {
        username: author.username,
        displayName: author.displayName,
        avatarUrl: author.avatarUrl,
        isVerified: author.isVerified,
      },
      caption,
      mediaUrl: POST_PHOTOS[i % POST_PHOTOS.length],
      mediaKey: null,
      hashtags,
      location: {
        name: loc.name,
        city: loc.city,
        geo: {
          type: "Point",
          coordinates: loc.coords,
        },
      },
      stats: {
        likesCount,
        commentsCount: 0,
        sharesCount,
      },
      recentComments: [],
      createdAt,
    });

    postCountByUser.set(authorIdx, (postCountByUser.get(authorIdx) || 0) + 1);
  }

  // 4. Insert 180 Comments (3 komentar per post rata-rata, beberapa 5 komentar) + embed 3 terbaru
  const comments = [];
  for (let pIdx = 0; pIdx < posts.length; pIdx++) {
    const post = posts[pIdx];
    const commentTotal = pIdx < 20 ? 4 : pIdx < 50 ? 3 : 2; // 20*4 + 30*3 + 10*2 = 190 komentar!
    const postComments = [];

    for (let c = 0; c < commentTotal; c++) {
      const commenter = users[(pIdx + c * 3 + 2) % users.length];
      const commentDate = new Date(post.createdAt.getTime() + (c + 1) * 12 * 60 * 1000);
      const commentDoc = {
        _id: new ObjectId(),
        postId: post._id,
        userId: commenter._id,
        authorSnapshot: {
          username: commenter.username,
          displayName: commenter.displayName,
          avatarUrl: commenter.avatarUrl,
        },
        text: COMMENT_TEXTS[(pIdx + c) % COMMENT_TEXTS.length],
        likesCount: (pIdx + c * 5) % 25,
        createdAt: commentDate,
      };
      comments.push(commentDoc);
      postComments.push(commentDoc);
    }

    // Urutkan descending & ambil 3 komentar terbaru untuk di-embed di `posts.recentComments`
    postComments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    post.stats.commentsCount = postComments.length;
    post.recentComments = postComments.slice(0, 3).map((cm) => ({
      commentId: cm._id,
      userId: cm.userId,
      username: cm.authorSnapshot.username,
      displayName: cm.authorSnapshot.displayName,
      avatarUrl: cm.authorSnapshot.avatarUrl,
      text: cm.text,
      createdAt: cm.createdAt,
    }));
  }

  await db.collection("posts").insertMany(posts);
  await db.collection("comments").insertMany(comments);

  // Update stats pada setiap user
  const userBulkOps = users.map((u, idx) => ({
    updateOne: {
      filter: { _id: u._id },
      update: {
        $set: {
          "stats.followersCount": followerCounts.get(idx) || 0,
          "stats.followingCount": followingCounts.get(idx) || 0,
          "stats.postsCount": postCountByUser.get(idx) || 0,
        },
      },
    },
  }));
  await db.collection("users").bulkWrite(userBulkOps);

  // 5. Insert 120 Notifications (termasuk beberapa untuk tari.studio)
  const notifications = [];
  const notifTypes = ["like", "comment", "follow", "share"];
  for (let i = 0; i < 120; i++) {
    const recipient = i < 20 ? users[0] : users[i % users.length];
    const actor = users[(i * 5 + 1) % users.length];
    if (recipient._id.equals(actor._id)) {
      continue;
    }
    const type = notifTypes[i % notifTypes.length];
    const relatedPost = posts[i % posts.length];
    const messageMap = {
      like: `@${actor.username} menyukai unggahanmu.`,
      comment: `@${actor.username} mengomentari unggahanmu.`,
      follow: `@${actor.username} mulai mengikuti kamu.`,
      share: `@${actor.username} membagikan unggahanmu.`,
    };
    notifications.push({
      _id: new ObjectId(),
      recipientId: recipient._id,
      actorId: actor._id,
      actorSnapshot: {
        username: actor.username,
        displayName: actor.displayName,
        avatarUrl: actor.avatarUrl,
      },
      type,
      postId: type === "follow" ? null : relatedPost._id,
      message: messageMap[type],
      isRead: i % 3 === 0,
      createdAt: new Date(now - (i + 1) * 45 * 60 * 1000),
    });
  }
  await db.collection("notifications").insertMany(notifications);

  return {
    users: users.length,
    posts: posts.length,
    comments: comments.length,
    follows: follows.length,
    notifications: notifications.length,
  };
}

// Jalankan langsung bila dipanggil via CLI
const isDirectRun = process.argv[1]?.endsWith("02-seed-data.mjs");
if (isDirectRun) {
  connectDb()
    .then(async ({ client, db }) => {
      try {
        console.log("=== [02] Seeding Data Simulasi Nafzone ===");
        const counts = await runSeed(db);
        console.table(counts);
        console.log("Seeding selesai!");
      } finally {
        await client.close();
      }
    })
    .catch((err) => {
      console.error("Gagal seeding:", err);
      process.exit(1);
    });
}
