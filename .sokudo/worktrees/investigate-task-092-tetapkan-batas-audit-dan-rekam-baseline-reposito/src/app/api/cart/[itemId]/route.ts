import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { updateCartItemQuantity, removeCartItem } from "@/lib/cart-service";
import { sameOriginGuard } from "@/lib/csrf";

type Props = { params: Promise<{ itemId: string }> };

export async function PATCH(request: NextRequest, { params }: Props) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { itemId } = await params;
  const body = await request.json();
  const { quantity } = body as { quantity?: unknown };

  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 0) {
    return NextResponse.json({ error: "quantity harus bilangan bulat >= 0." }, { status: 400 });
  }

  const result = await updateCartItemQuantity(session.user.id, itemId, quantity);
  if (!result) {
    return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json(result);
}

export async function DELETE(request: NextRequest, { params }: Props) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { itemId } = await params;
  const result = await removeCartItem(session.user.id, itemId);
  if (!result) {
    return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json(result);
}
