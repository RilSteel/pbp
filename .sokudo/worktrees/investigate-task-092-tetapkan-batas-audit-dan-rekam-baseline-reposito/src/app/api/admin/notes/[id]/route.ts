import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import type { Prisma } from "@prisma/client";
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
    return NextResponse.json({ error: "Cuma admin yang bisa ubah note." }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const { label, emoji, imageUrl, category, description, color, accent } = body;

  const existing = await prisma.note.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Note gak ketemu." }, { status: 404 });
  }

  const toNullableStr = (v: unknown): string | null | undefined =>
    v === undefined ? undefined : v === "" ? null : String(v);

  const data: Prisma.NoteUpdateInput = {};
  if (label !== undefined && label !== existing.label) {
    const nextSlug = slugify(label);
    const taken = await prisma.note.findUnique({ where: { slug: nextSlug } });
    if (taken && taken.id !== id) {
      return NextResponse.json(
        { error: `Slug "${nextSlug}" udah kepake note lain.` },
        { status: 409 }
      );
    }
    data.label = label;
    data.slug = nextSlug;
  }
  if (emoji !== undefined) data.emoji = emoji;
  if (imageUrl !== undefined) data.imageUrl = toNullableStr(imageUrl);
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;
  if (color !== undefined) data.color = color;
  if (accent !== undefined) data.accent = accent;

  const note = await prisma.note.update({
    where: { id },
    data,
  });

  revalidateCatalog();
  return NextResponse.json(note);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa hapus note." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.note.findUnique({
    where: { id },
    include: { _count: { select: { parfumNotes: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Note gak ketemu." }, { status: 404 });
  }

  if (existing._count.parfumNotes > 0) {
    return NextResponse.json(
      {
        error: `Note "${existing.label}" masih dipakai di ${existing._count.parfumNotes} parfum — hapus dulu dari parfum-parfum itu (lewat Prisma Studio) sebelum note-nya bisa dihapus.`,
      },
      { status: 409 }
    );
  }

  await prisma.note.delete({ where: { id } });

  revalidateCatalog();
  return NextResponse.json({ ok: true });
}
