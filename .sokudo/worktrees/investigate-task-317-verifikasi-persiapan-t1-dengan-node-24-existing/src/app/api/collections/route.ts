import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  toggleCollection,
  isInCollection,
  getUserCollections,
} from "@/lib/collection-service";
import { parseBody, collectionSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const parsed = await parseBody(request, collectionSchema);
  if (!parsed.ok) return parsed.response;

  try {
    const result = await toggleCollection(session.user.id, parsed.data.parfumId);
    revalidateCatalog();
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Gagal mengubah koleksi. Coba lagi." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parfumId = searchParams.get("parfumId");

  if (parfumId) {
    const inCollection = await isInCollection(session.user.id, parfumId);
    return NextResponse.json({ inCollection });
  }

  const collections = await getUserCollections(session.user.id);
  return NextResponse.json({ collections });
}