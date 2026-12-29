# nafzone — Backend & Aplikasi Media Sosial (Nusantara Connect)

Tugas Besar Basis Data NoSQL (MongoDB) yang mengimplementasikan arsitektur database media sosial modern lengkap dengan desain antarmuka berdasarkan Figma **Design-Nafzone**, **Railway MongoDB (Replica Set)**, dan **Railway Bucket (S3 Object Storage)**.

## Teknologi yang Digunakan
- **Full-Stack Framework**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database**: MongoDB 8.0/9.0 (Official `mongodb` Node.js Driver + Replica Set `rs0` untuk ACID Transaction)
- **Object Storage**: Railway Bucket (`nafzone-media`, S3-compatible via `@aws-sdk/client-s3`)
- **Cloud Hosting**: Railway

## 5 Collection Utama
1. **`users`** — Profil pengguna dan angka statistik akun (`followersCount`, `followingCount`, `postsCount`) yang di-embed (*Computed Pattern*).
2. **`posts`** — Konten unggahan, lokasi koordinat GeoJSON (`2dsphere`), dan **3 komentar terbaru** (`recentComments`) yang di-embed (*Subset Pattern*) agar beranda cepat dimuat.
3. **`comments`** — Seluruh riwayat komentar secara terpisah (*Referencing*) agar dokumen post tidak melebihi batas BSON 16 MB.
4. **`follows`** — Relasi `followerId` → `followingId` secara terpisah dengan unique index `{ followerId: 1, followingId: 1 }` untuk menghindari *Unbounded Array*.
5. **`notifications`** — Riwayat notifikasi dengan **TTL Index 30 hari** (`expireAfterSeconds: 2592000`) sehingga otomatis terhapus setelah 30 hari.

## Skrip Tugas Besar (`scripts/`)
| Perintah | Deskripsi |
| --- | --- |
| `npm run db:setup` | Membuat 5 collection & seluruh index (Unique, Compound, `2dsphere`, TTL 30 hari) |
| `npm run db:seed` | Mengisi data simulasi (22 users, 60 posts, 190 comments, 120 follows, 119 notifications) |
| `npm run db:manipulasi` | Uji ACID Transaction follow (Rollback & Commit), update 3 `recentComments`, dan hapus massal `#spam`/`#judol` |
| `npm run db:aggregations` | Menjalankan 4 Aggregation Pipeline (Trending 24 Jam, Home Feed, Top 5 Kreator, Unggahan Terbanyak) |
| `npm run db:explain` | Benchmark `.explain("executionStats")` Home Feed sebelum vs sesudah Compound Index |
| `npm run db:backup` | Export backup database (`.bson`, `.metadata.json`, `.ejson.json`) ke `backup/nafzone-dump/` |
| `npm run report:pdf` | Menghasilkan laporan lengkap `docs/Laporan_Tubes_BDNR_Nafzone.pdf` |

## Variabel Lingkungan (`.env.local` / Railway)
Lihat `.env.example`. Pada Railway, hubungkan langsung ke service **MongoDB** dan Bucket **nafzone-media**:
- `MONGO_URL=${{MongoDB.MONGO_URL}}`
- `S3_ENDPOINT=${{nafzone-media.ENDPOINT}}`
- `S3_BUCKET=${{nafzone-media.BUCKET}}`
- `S3_REGION=${{nafzone-media.REGION}}`
- `S3_ACCESS_KEY_ID=${{nafzone-media.ACCESS_KEY_ID}}`
- `S3_SECRET_ACCESS_KEY=${{nafzone-media.SECRET_ACCESS_KEY}}`
