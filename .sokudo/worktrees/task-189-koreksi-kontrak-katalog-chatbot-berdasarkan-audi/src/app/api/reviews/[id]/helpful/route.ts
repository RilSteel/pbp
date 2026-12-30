import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user) {
    return NextResponse.json({ error: "Harus login buat vote." }, { status: 401 });
  }

  const { id: reviewId } = await params;

  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) {
    return NextResponse.json({ error: "Review gak ketemu." }, { status: 404 });
  }

  const userId = session.user.id;

  if (review.userId === userId) {
    return NextResponse.json(
      { error: "Gak bisa vote review kamu sendiri." },
      { status: 400 }
    );
  }

  const { helpful } = await prisma.$transaction(async (tx) => {
    const existing = await tx.helpfulVote.findUnique({
      where: { userId_reviewId: { userId, reviewId } },
    });

    if (existing) {
      await tx.helpfulVote.delete({ where: { id: existing.id } });
    } else {
      try {
        await tx.helpfulVote.create({ data: { userId, reviewId } });
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          await tx.helpfulVote.deleteMany({
            where: { userId, reviewId },
          });
        } else {
          throw err;
        }
      }
    }

    const count = await tx.helpfulVote.count({ where: { reviewId } });
    await tx.review.update({ where: { id: reviewId }, data: { helpful: count } });

    return { helpful: count };
  });

  revalidateCatalog();
  return NextResponse.json({ helpful });
}
