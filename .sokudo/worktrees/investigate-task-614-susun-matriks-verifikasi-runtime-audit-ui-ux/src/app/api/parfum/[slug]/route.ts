import { NextRequest, NextResponse } from "next/server";
import { getParfumDetailDb } from "@/lib/parfum-service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  try {
    const body = await getParfumDetailDb(slug);
    if (!body) {
      return NextResponse.json({ error: "Parfum tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json(body);
  } catch (error) {
    console.error(`GET /api/parfum/${slug} gagal:`, error);
    return NextResponse.json({ error: "Gagal mengambil detail parfum" }, { status: 500 });
  }
}
