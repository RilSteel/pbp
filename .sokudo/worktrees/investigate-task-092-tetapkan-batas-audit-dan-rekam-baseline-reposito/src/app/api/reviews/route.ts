import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { createReview, ReviewError } from "@/lib/review-service";
import { parseBody, createReviewSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { createLogger } from "@/lib/logger";
import { sameOriginGuard } from "@/lib/csrf";

const logger = createLogger("api/reviews");

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user) {
    return NextResponse.json(
      { error: "Harus login buat nulis review." },
      { status: 401 }
    );
  }

  const parsed = await parseBody(request, createReviewSchema);
  if (!parsed.ok) return parsed.response;

  const { parfumId, rating, text } = parsed.data;

  let review;
  try {
    review = await createReview({
      userId: session.user.id,
      parfumId,
      rating,
      text,
    });
  } catch (err) {
    if (err instanceof ReviewError) {
      logger.warn("POST /api/reviews ditolak", {
        userId: session.user.id,
        reason: err.message,
        status: err.status,
      });
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    logger.error("POST /api/reviews gagal", {
      userId: session.user.id,
      error: err,
    });
    return NextResponse.json(
      { error: "Gagal menyimpan review. Coba lagi." },
      { status: 500 }
    );
  }

  revalidateCatalog();
  return NextResponse.json(
    {
      id: review.id,
      userId: review.userId,
      user: review.user.name ?? "Pengguna",
      avatar: review.user.image ?? review.user.name?.charAt(0).toUpperCase() ?? "?",
      rating: review.rating,
      date: review.createdAt.toISOString(),
      text: review.text,
      helpful: review.helpful,
      verifiedPurchase: review.orderItemId !== null,
    },
    { status: 201 }
  );
}
