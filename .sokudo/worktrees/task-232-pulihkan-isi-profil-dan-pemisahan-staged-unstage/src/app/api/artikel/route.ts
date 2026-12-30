import { NextRequest, NextResponse } from "next/server";
import { getArtikelListDb } from "@/lib/artikel-service";

const DEFAULT_PAGE_SIZE = 6;
const MAX_PAGE_SIZE = 24;
const MAX_PAGE = 100;

function parsePageParam(raw: string | null, fallback: number, max?: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return max ? Math.min(n, max) : n;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parsePageParam(searchParams.get("page"), 1, MAX_PAGE);
  const pageSize = parsePageParam(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);

  try {
    const body = await getArtikelListDb({
      tag: searchParams.get("tag"),
      sort: searchParams.get("sort"),
      page,
      pageSize,
    });
    return NextResponse.json(body);
  } catch (error) {
    console.error("GET /api/artikel gagal:", error);
    return NextResponse.json({ error: "Gagal mengambil daftar artikel" }, { status: 500 });
  }
}
