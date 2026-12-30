import { NextRequest, NextResponse } from "next/server";
import { searchParfumsDb } from "@/lib/parfum-service";

const SUGGEST_LIMIT = 6;

export async function GET(request: NextRequest) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ items: [], total: 0 });

  try {
    const { items, total } = await searchParfumsDb(q);
    return NextResponse.json({
      items: items.slice(0, SUGGEST_LIMIT).map((p) => ({
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        emoji: p.emoji,
        bgGradient: p.bgGradient,
        rating: p.rating,
      })),
      total,
    });
  } catch (error) {
    console.error("GET /api/search/suggest gagal:", error);
    return NextResponse.json({ error: "Gagal mengambil saran pencarian" }, { status: 500 });
  }
}
