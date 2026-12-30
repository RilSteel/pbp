import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeParfumRating } from "@/lib/parfum-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";
import { parseBody, reviewUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user) {
    return NextResponse.json({ error: "Harus login." }, { status: 401 });
  }

  const { id } = await params;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) {
    return NextResponse.json({ error: "Review gak ketemu." }, { status: 404 });
  }

  // Edit hanya boleh oleh penulis. Admin cuma bisa menghapus review yang melanggar aturan.
  if (session.user.id !== review.userId) {
    return NextResponse.json(
      { error: "Cuma penulis review yang bisa edit." },
      { status: 403 }
    );
  }

  const parsed = await parseBody(request, reviewUpdateSchema);
  if (!parsed.ok) return parsed.response;
  const { text, rating } = parsed.data;

  const ratingChanged = rating !== undefined && rating !== review.rating;

  const updated = await prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({
      where: { id },
      data: {
        text,
        ...(rating !== undefined ? { rating } : {}),
      },
      include: { user: true },
    });

    if (ratingChanged) {
      await recomputeParfumRating(updated.parfumId, tx);
    }

    return updated;
  });

  revalidateCatalog();
  return NextResponse.json({
    id: updated.id,
    userId: updated.userId,
    user: updated.user.name ?? "Pengguna",
    avatar: updated.user.image ?? updated.user.name?.charAt(0).toUpperCase() ?? "?",
    rating: updated.rating,
    date: updated.createdAt.toISOString(),
    text: updated.text,
    helpful: updated.helpful,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user) {
    return NextResponse.json({ error: "Harus login." }, { status: 401 });
  }

  const { id } = await params;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) {
    return NextResponse.json({ error: "Review gak ketemu." }, { status: 404 });
  }

  if (session.user.id !== review.userId && !isAdminRole(session.user.role)) {
    return NextResponse.json(
      { error: "Cuma penulis review atau admin yang bisa hapus." },
      { status: 403 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id } });
    await recomputeParfumRating(review.parfumId, tx);
  });

  revalidateCatalog();
  return NextResponse.json({ ok: true });
}