import { prisma } from "@/lib/prisma";
import { Prisma, type OrderStatus } from "@prisma/client";
import { recomputeParfumRating } from "@/lib/parfum-service";
import { isReviewRateLimited, recordReviewAttempt } from "@/lib/rate-limit";

export class ReviewError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ReviewError";
    this.status = status;
  }
}

const PAID_STATUSES: OrderStatus[] = ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"];

export type CreateReviewInput = {
  userId: string;
  parfumId: string;
  rating: number;
  text: string;
};

export type CreatedReview = Prisma.ReviewGetPayload<{ include: { user: true } }>;

export async function createReview(input: CreateReviewInput): Promise<CreatedReview> {
  const { userId, parfumId, rating, text } = input;

  if (await isReviewRateLimited(userId)) {
    throw new ReviewError(
      "Terlalu banyak review dalam sejam. Tunggu sebentar lalu coba lagi.",
      429
    );
  }

  const parfum = await prisma.parfum.findUnique({ where: { id: parfumId } });
  if (!parfum) {
    throw new ReviewError("Parfum gak ketemu.", 404);
  }

  const paidOrderItem = await prisma.orderItem.findFirst({
    where: {
      parfumId,
      quantity: { gt: 0 },
      order: { userId, status: { in: PAID_STATUSES } },
    },
    select: { id: true, orderId: true },
  });
  const orderId = paidOrderItem?.orderId ?? null;

  const existing = await prisma.review.findFirst({
    where: { userId, parfumId, orderId },
    select: { id: true },
  });
  if (existing) {
    throw new ReviewError(
      "Kamu sudah pernah mereview parfum ini dari pesanan ini.",
      409
    );
  }

  let created: CreatedReview;
  try {
    created = await prisma.$transaction(async (tx) => {
      const row = await tx.review.create({
        data: {
          parfumId,
          userId,
          rating,
          text: text.trim(),
          orderItemId: paidOrderItem?.id ?? null,
          orderId,
        },
        include: { user: true },
      });

      await recomputeParfumRating(parfumId, tx);

      return row;
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new ReviewError(
        "Kamu sudah pernah mereview parfum ini dari pesanan ini.",
        409
      );
    }
    throw err;
  }

  await recordReviewAttempt(userId);

  return created;
}
