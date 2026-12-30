import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { updateCartItemQuantity, removeCartItem } from "@/lib/cart-service";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody, updateCartItemSchema } from "@/lib/validation";

type Props = { params: Promise<{ itemId: string }> };

export async function PATCH(request: NextRequest, { params }: Props) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { itemId } = await params;
  const parsed = await parseBody(request, updateCartItemSchema);
  if (!parsed.ok) return parsed.response;

  const result = await updateCartItemQuantity(session.user.id, itemId, parsed.data.quantity);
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
