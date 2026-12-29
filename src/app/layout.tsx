import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "nafzone — Ruang Untuk Berbagi (Nusantara Connect)",
  description:
    "Media sosial Nusantara Connect berbasis MongoDB, Railway Bucket, dan Next.js untuk Tugas Besar Basis Data NoSQL.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
