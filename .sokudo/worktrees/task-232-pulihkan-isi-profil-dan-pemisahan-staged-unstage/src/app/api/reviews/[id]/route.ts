import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeParfumRating } from "@/lib/parfum-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";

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

  if (session.user.id !== review.userId && session.user.role !== "admin") {
    return NextResponse.json(
      { error: "Cuma penulis review atau admin yang bisa edit." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const { text, rating } = body as { text?: unknown; rating?: unknown };

  if (typeof text !== "string" || text.trim().length < 10) {
    return NextResponse.json({ error: "text minimal 10 karakter." }, { status: 400 });
  }
  if (rating !== undefined && (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return NextResponse.json({ error: "rating harus bilangan bulat 1-5." }, { status: 400 });
  }

  const ratingChanged = rating !== undefined && rating !== review.rating;

  const updated = await prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({
      where: { id },
      data: {
        text: text.trim(),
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

  if (session.user.id !== review.userId && session.user.role !== "admin") {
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
