import { NextRequest, NextResponse } from "next/server";
import { getArtikelDetailDb } from "@/lib/artikel-service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  try {
    const body = await getArtikelDetailDb(slug);
    if (!body) {
      return NextResponse.json({ error: "Artikel tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json(body);
  } catch (error) {
    console.error(`GET /api/artikel/${slug} gagal:`, error);
    return NextResponse.json({ error: "Gagal mengambil detail artikel" }, { status: 500 });
  }
}
