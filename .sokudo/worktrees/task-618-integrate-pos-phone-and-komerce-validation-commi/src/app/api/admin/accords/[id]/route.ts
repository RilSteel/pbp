import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";
import { accordSchema, parseBody } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah accord." }, { status: 403 });
  }

  const { id } = await params;
  const parsed = await parseBody(request, accordSchema);
  if (!parsed.ok) return parsed.response;
  const { name } = parsed.data;

  const existing = await prisma.accordTag.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Accord gak ketemu." }, { status: 404 });
  }

  if (name !== existing.name) {
    const nameTaken = await prisma.accordTag.findUnique({ where: { name } });
    if (nameTaken) {
      return NextResponse.json({ error: `Accord "${name}" udah ada.` }, { status: 409 });
    }
  }

  const tag = await prisma.accordTag.update({ where: { id }, data: { name } });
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
  if (!isAdminRole(session?.user?.role)) {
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
