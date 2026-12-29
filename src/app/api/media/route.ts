import { NextRequest, NextResponse } from "next/server";
import { getMediaSignedUrl } from "@/lib/storage";

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "Parameter key wajib diisi." }, { status: 400 });
  }
  try {
    const signedUrl = await getMediaSignedUrl(key);
    if (!signedUrl) {
      return NextResponse.json(
        { error: "Railway Bucket belum dikonfigurasi." },
        { status: 503 }
      );
    }
    return NextResponse.redirect(signedUrl);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengambil media" },
      { status: 500 }
    );
  }
}
