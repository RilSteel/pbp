import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah accord." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.accordTag.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Accord gak ketemu." }, { status: 404 });
  }

  const { name } = await request.json();
  if (!name || !name.trim()) {
    return NextResponse.json({ error: "Nama accord wajib diisi." }, { status: 400 });
  }

  const trimmed = name.trim();
  if (trimmed !== existing.name) {
    const nameTaken = await prisma.accordTag.findUnique({ where: { name: trimmed } });
    if (nameTaken) {
      return NextResponse.json({ error: `Accord "${trimmed}" udah ada.` }, { status: 409 });
    }
  }

  const tag = await prisma.accordTag.update({ where: { id }, data: { name: trimmed } });
  revalidateCatalog();
  return NextResponse.json(tag);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa hapus accord." }, { status: 403 });
  }

  const { id } = await params;
  const tag = await prisma.accordTag.findUnique({
    where: { id },
    include: { _count: { select: { parfums: true } } },
  });
  if (!tag) {
    return NextResponse.json({ error: "Accord gak ketemu." }, { status: 404 });
  }
  if (tag._count.parfums > 0) {
    return NextResponse.json(
      { error: `Accord "${tag.name}" masih dipakai ${tag._count.parfums} parfum.` },
      { status: 409 }
    );
  }

  await prisma.accordTag.delete({ where: { id } });
  revalidateCatalog();
  return NextResponse.json({ ok: true });
}
