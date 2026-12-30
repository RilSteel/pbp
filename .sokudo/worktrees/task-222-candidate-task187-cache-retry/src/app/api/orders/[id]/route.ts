import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getOrderById } from "@/lib/order-service";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { id } = await params;
  const role = (session.user as { role?: string }).role;
  const isAdmin = role === "ADMIN" || role === "admin";
  const order = await getOrderById(id, session.user.id, { isAdmin });
  if (order) return NextResponse.json(order);

  const exists = await prisma.order.findUnique({
    where: { id },
    select: { id: true },
  });
  if (exists) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 403 });
  }
  return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
}
