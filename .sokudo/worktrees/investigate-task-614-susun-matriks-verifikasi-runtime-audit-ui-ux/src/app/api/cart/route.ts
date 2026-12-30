import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getCart, addToCart, clearCart, CartError } from "@/lib/cart-service";
import { StockError } from "@/lib/stock-service";
import { parseBody, addToCartSchema } from "@/lib/validation";
import { sameOriginGuard } from "@/lib/csrf";
import { createLogger } from "@/lib/logger";

const logger = createLogger("api-cart");

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const cart = await getCart(session.user.id);
  return NextResponse.json(cart);
}

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const parsed = await parseBody(request, addToCartSchema);
  if (!parsed.ok) return parsed.response;

  const { parfumId, quantity } = parsed.data;

  try {
    const cart = await addToCart(session.user.id, parfumId, quantity);
    return NextResponse.json(cart, { status: 200 });
  } catch (err) {
    if (err instanceof StockError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof CartError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    logger.error("POST /api/cart gagal", {
      userId: session.user.id,
      error: err,
    });
    return NextResponse.json(
      { error: "Gagal menambah ke keranjang. Coba lagi." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  await clearCart(session.user.id);
  return NextResponse.json({ items: [], subtotal: 0, totalItems: 0, totalWeightGram: 0 });
}