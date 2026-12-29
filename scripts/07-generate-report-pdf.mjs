/**
 * Skrip 07: Generator Laporan PDF Tugas Besar Basis Data NoSQL — Nafzone (Nusantara Connect)
 * Membaca hasil eksekusi aktual dari docs/aggregation-results.json & docs/benchmark-results.json
 * dan menghasilkan docs/Laporan_Tubes_BDNR_Nafzone.pdf
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(__dirname, "../docs");
fs.mkdirSync(docsDir, { recursive: true });

const benchmarkPath = path.join(docsDir, "benchmark-results.json");
const aggPath = path.join(docsDir, "aggregation-results.json");

const benchmark = fs.existsSync(benchmarkPath)
  ? JSON.parse(fs.readFileSync(benchmarkPath, "utf8"))
  : null;
const agg = fs.existsSync(aggPath)
  ? JSON.parse(fs.readFileSync(aggPath, "utf8"))
  : null;

const pdfPath = path.join(docsDir, "Laporan_Tubes_BDNR_Nafzone.pdf");
const doc = new PDFDocument({ margin: 50, size: "A4" });
const stream = fs.createWriteStream(pdfPath);
doc.pipe(stream);

const TEAL = "#0e9b8b";
const INK = "#0c1726";
const MUTED = "#4b5563";

function addSectionTitle(num, title) {
  doc.moveDown(0.8);
  doc.font("Helvetica-Bold").fontSize(13).fillColor(TEAL).text(`${num}. ${title}`);
  doc
    .moveTo(50, doc.y + 2)
    .lineTo(545, doc.y + 2)
    .strokeColor("#e5e7eb")
    .lineWidth(1)
    .stroke();
  doc.moveDown(0.4);
  doc.font("Helvetica").fontSize(10).fillColor(INK);
}

function addSubTitle(title) {
  doc.moveDown(0.4);
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(INK).text(title);
  doc.font("Helvetica").fontSize(10).fillColor(MUTED);
}

function addBullet(text) {
  doc.font("Helvetica").fontSize(9.5).fillColor(INK).text(`•  ${text}`, { indent: 12, lineGap: 2 });
}

// Cover Header
doc.rect(0, 0, 595.28, 125).fill("#0c1726");
doc.font("Helvetica-Bold").fontSize(10).fillColor("#5eead4").text("TUGAS BESAR BASIS DATA NOSQL (BDNR)", 50, 32);
doc
  .font("Helvetica-Bold")
  .fontSize(22)
  .fillColor("#ffffff")
  .text("Perancangan Backend Media Sosial Nafzone", 50, 50);
doc
  .font("Helvetica")
  .fontSize(11)
  .fillColor("#cbd5e1")
  .text("Adaptasi Nusantara Connect · MongoDB Replica Set · Railway Cloud · Railway Bucket (S3)", 50, 82);

doc.y = 145;
doc.fillColor(INK).font("Helvetica").fontSize(10);
doc.text("Repositori GitHub : https://github.com/anakedwii/nafzone.git");
doc.text("Desain UI Figma   : Design-Nafzone (Light & Dark Web Interface)");
doc.text("Stack Teknologi   : TypeScript, Next.js (App Router), Official MongoDB Node.js Driver, Railway Bucket S3");
doc.text(`Tanggal Laporan   : ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`);

// BAB 1
addSectionTitle("1", "Rancangan Skema 5 Collection & Strategi Embedding vs Referencing");
doc.text(
  "Sistem penyimpanan Nafzone dirancang menggunakan MongoDB dengan pendekatan hybrid (kombinasi Embedding dan Referencing) untuk menyeimbangkan kecepatan baca (read-heavy social feed) dan batas ukuran dokumen BSON (16 MB).",
  { align: "justify", lineGap: 2 }
);

addSubTitle("1.1 Collection `users` (Embedded Computed Stats)");
addBullet("Field utama: _id, username (unique), displayName, email (unique), bio, avatarUrl, location, isVerified, stats { followersCount, followingCount, postsCount }, createdAt.");
addBullet("Alasan Embedding `stats`: Menghindari query countDocuments() yang mahal setiap kali halaman profil dibuka. Counter diperbarui secara atomik menggunakan operator $inc.");

addSubTitle("1.2 Collection `posts` (Embedded 3 `recentComments` + GeoJSON 2dsphere)");
addBullet("Field utama: _id, authorId (ref users), authorSnapshot (Extended Reference), caption, mediaUrl, mediaKey (Railway Bucket), hashtags[], location { name, city, geo: GeoJSON Point }, stats { likesCount, commentsCount, sharesCount }, recentComments[] (maks 3), createdAt.");
addBullet("Alasan Embedding `recentComments` (Subset Pattern): Halaman beranda hanya perlu menampilkan 3 komentar terbaru tanpa melakukan $lookup ke collection comments pada setiap kartu post.");
addBullet("Alasan GeoJSON `2dsphere`: Memungkinkan pencarian unggahan berbasis lokasi koordinat di seluruh Nusantara.");

addSubTitle("1.3 Collection `comments` (Referencing)");
addBullet("Field utama: _id, postId (ref posts), userId (ref users), authorSnapshot, text, likesCount, createdAt.");
addBullet("Alasan Referencing: Sebuah unggahan viral dapat memiliki puluhan ribu komentar. Memisahkan seluruh riwayat komentar mencegah dokumen posts membengkak melewati batas 16 MB.");

addSubTitle("1.4 Collection `follows` (Referencing)");
addBullet("Field utama: _id, followerId (ref users), followingId (ref users), createdAt. Unique compound index: { followerId: 1, followingId: 1 }.");
addBullet("Alasan Referencing: Mencegah anti-pattern Unbounded Array pada akun publik/artis yang memiliki jutaan pengikut.");

addSubTitle("1.5 Collection `notifications` (TTL Index 30 Hari)");
addBullet("Field utama: _id, recipientId, actorId, actorSnapshot, type (follow|like|comment|share), postId, message, isRead, createdAt.");
addBullet("TTL Index: `idx_notifications_ttl_30d` pada `{ createdAt: 1 }` dengan `expireAfterSeconds: 2592000` (30 hari). MongoDB otomatis menghapus notifikasi lama sehingga ukuran storage tetap efisien.");

// BAB 2
addSectionTitle("2", "Seeding Data Simulasi (Dummy)");
doc.text("Skrip `scripts/02-seed-data.mjs` menghasilkan data simulasi Nusantara yang melampaui seluruh batas minimal tugas besar:", { lineGap: 2 });
doc.moveDown(0.3);
addBullet("users: 22 pengguna (minimal 20) — termasuk persona Desain Figma: @tari.studio, @nadia.rupa, @raka.dapur, @maya.senja, dll.");
addBullet("posts: 60 unggahan (minimal 50) — lengkap dengan koordinat GeoJSON, 24 unggahan dalam 24 jam terakhir, dan 4 unggahan berlabel #spam / #judol.");
addBullet("comments: 190 komentar (minimal 150) — sekaligus mengisi 3 komentar terbaru ke `posts.recentComments`.");
addBullet("follows: 120 relasi mengikuti (minimal 100) — sinkron dengan `followersCount` & `followingCount`.");
addBullet("notifications: 119 notifikasi (minimal 100) — dilindungi TTL Index 30 hari.");

// BAB 3
addSectionTitle("3", "Pengujian Manipulasi Data & ACID Transaction");
addSubTitle("3.1 ACID Transaction pada Proses Follow (Replica Set rs0)");
addBullet("Proses follow menggabungkan 3 operasi dalam satu `session.withTransaction()`: (1) insert dokumen ke `follows`, (2) $inc `followingCount` & `followersCount` di `users`, dan (3) insert dokumen ke `notifications`.");
addBullet("Uji Rollback (Simulasi Error): Error disuntikkan sebelum insert notifikasi -> MongoDB membatalkan seluruh transaksi secara atomik (`followInserted: false`, angka counter di `users` tidak berubah).");
addBullet("Uji Commit Sukses: Seluruh perubahan pada 3 collection tersimpan serentak.");

addSubTitle("3.2 Sinkronisasi 3 Komentar Terbaru di Dokumen `posts`");
addBullet("Setiap komentar baru disimpan ke `comments` dan mendorong ringkasan komentar ke `posts.recentComments` menggunakan `$push: { recentComments: { $each: [item], $sort: { createdAt: -1 }, $slice: 3 } }`.");
addBullet("Hasil uji: Post dengan 5 komentar tetap menyimpan tepat 3 komentar terbaru pada array `recentComments` dengan komentar paling baru di indeks 0.");

addSubTitle("3.3 Hapus Massal Post & Komentar Mengandung #spam atau #judol");
addBullet("Skrip `scripts/03-manipulasi-data.mjs` mencari seluruh post dengan `{ hashtags: { $in: ['#spam', '#judol'] } }`, lalu menjalankan `comments.deleteMany({ postId: { $in: postIds } })` diikuti `posts.deleteMany({ _id: { $in: postIds } })`.");
addBullet("Hasil uji: 4 post terdeteksi dan terhapus bersama 8 komentar terkaitnya secara bersih.");

// BAB 4
doc.addPage();
addSectionTitle("4", "Hasil Eksekusi 4 Aggregation Pipeline");

if (agg) {
  addSubTitle("4.1 Pipeline 1 — Top 5 Tagar Trending (24 Jam Terakhir)");
  for (const [i, t] of (agg.trendingHashtags || []).entries()) {
    addBullet(`#${i + 1} ${t.hashtag} — ${t.postCount} unggahan, ${t.totalLikes} suka, ${t.totalComments} komentar, ${t.totalShares} share (skor: ${t.trendScore})`);
  }

  addSubTitle("4.2 Pipeline 2 — Linimasa (Home Feed) 10 Unggahan Terbaru (@tari.studio)");
  for (const [i, p] of (agg.homeFeed || []).slice(0, 6).entries()) {
    addBullet(`${i + 1}. @${p.author} (${p.location}) — ${p.likes} suka, ${p.comments} komentar (embedded: ${p.embeddedRecentCount}/3)`);
  }
  doc.font("Helvetica-Oblique").fontSize(9).fillColor(MUTED).text("   (... total 10 unggahan terbaru dari akun yang diikuti oleh @tari.studio)");

  addSubTitle("4.3 Pipeline 3 — Top 5 Kreator Interaksi Tertinggi (like×1 + komen×3 + share×5)");
  for (const [i, c] of (agg.topCreators || []).entries()) {
    addBullet(`${i + 1}. @${c.username} (${c.displayName}) — ${c.engagementPoints} poin (${c.totalLikes} suka, ${c.totalComments} komen, ${c.totalShares} share)`);
  }

  addSubTitle("4.4 Pipeline 4 — Pencarian Unggahan Terbanyak ($facet Kreator & Kota)");
  for (const city of agg.mostPosts?.byCity || []) {
    addBullet(`Kota ${city.city}: ${city.postCount} unggahan (${city.totalLikes} total suka)`);
  }
}

// BAB 5
addSectionTitle("5", "Pengujian Performa Home Feed dengan .explain(\"executionStats\")");
doc.text(
  "Pengujian dilakukan pada query linimasa `posts.find({ authorId: { $in: followingIds } }).sort({ createdAt: -1 }).limit(10)` sebelum dan sesudah pemasangan Compound Index `{ authorId: 1, createdAt: -1 }`.",
  { align: "justify", lineGap: 2 }
);
doc.moveDown(0.4);

if (benchmark) {
  const before = benchmark.beforeIndex;
  const after = benchmark.afterIndex;
  const reduction =
    before.totalDocsExamined > 0
      ? (((before.totalDocsExamined - after.totalDocsExamined) / before.totalDocsExamined) * 100).toFixed(1)
      : "0";

  addSubTitle("Perbandingan Hasil Aktual:");
  addBullet(`SEBELUM INDEX : Stage = ${before.stages.join(" -> ")} | totalDocsExamined = ${before.totalDocsExamined} | totalKeysExamined = ${before.totalKeysExamined} | executionTimeMillis = ${before.executionTimeMillis} ms | nReturned = ${before.nReturned}`);
  addBullet(`SESUDAH INDEX : Stage = ${after.stages.slice(0, 4).join(" -> ")} | totalDocsExamined = ${after.totalDocsExamined} | totalKeysExamined = ${after.totalKeysExamined} | executionTimeMillis = ${after.executionTimeMillis} ms | nReturned = ${after.nReturned}`);
  doc.moveDown(0.3);
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor(TEAL)
    .text(
      `Analisis: Setelah memasang compound index { authorId: 1, createdAt: -1 }, jumlah dokumen yang dipindai turun sebesar ${reduction}% (dari ${before.totalDocsExamined} dokumen menjadi hanya ${after.totalDocsExamined} dokumen — tepat sejumlah nReturned), dan MongoDB tidak lagi melakukan full collection scan (COLLSCAN) maupun blocking in-memory SORT.`
    );
}

// BAB 6
addSectionTitle("6", "Arsitektur Cloud (Railway MongoDB + Railway Bucket) & Backup");
addBullet("Database Production: MongoDB 8.0 di Railway dengan konfigurasi Replica Set (`RS_ENABLED=true`, `RS_NAME=rs0`) agar multi-document ACID Transaction berjalan native di cloud.");
addBullet("Object Storage: Railway Bucket (`nafzone-media`, region `sin`) diakses melalui `@aws-sdk/client-s3` menggunakan reference variables Railway (`${{nafzone-media.*}}`).");
addBullet("Backup Database: Tersedia di folder `backup/nafzone-dump/nafzone/` berisi file `.bson`, `.metadata.json` (kompatibel mongorestore), serta `.ejson.json` untuk inspeksi langsung.");

doc.end();

stream.on("finish", () => {
  console.log(`Laporan PDF berhasil dibuat: ${pdfPath}`);
});
