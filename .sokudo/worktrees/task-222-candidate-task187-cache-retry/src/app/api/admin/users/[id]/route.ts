import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa mengubah pengguna." }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const { role } = body as { role?: string };

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }

  if (role !== undefined && ["user", "admin"].includes(role)) {
    await prisma.user.update({ where: { id }, data: { role } });
    revalidateCatalog();
    return NextResponse.json(await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true } }));
  }

  return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa menghapus pengguna." }, { status: 403 });
  }

  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }

  await prisma.user.delete({ where: { id } });
  revalidateCatalog();
  return NextResponse.json({ message: "Pengguna berhasil dihapus." });
}
