import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";
import { brandSchema, parseBody } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah brand." }, { status: 403 });
  }

  const { id } = await params;
  const parsed = await parseBody(request, brandSchema);
  if (!parsed.ok) return parsed.response;
  const { name } = parsed.data;

  const existing = await prisma.brand.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Brand gak ketemu." }, { status: 404 });
  }

  const slug = slugify(name);
  if (slug !== existing.slug) {
    const slugTaken = await prisma.brand.findUnique({ where: { slug } });
    if (slugTaken) {
      return NextResponse.json({ error: `Brand "${name}" udah ada.` }, { status: 409 });
    }
  }

  const brand = await prisma.brand.update({
    where: { id },
    data: { name, slug },
  });
  revalidateCatalog();
  return NextResponse.json(brand);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa hapus brand." }, { status: 403 });
  }

  const { id } = await params;
  const brand = await prisma.brand.findUnique({
    where: { id },
    include: { _count: { select: { parfums: true } } },
  });
  if (!brand) {
    return NextResponse.json({ error: "Brand gak ketemu." }, { status: 404 });
  }
  if (brand._count.parfums > 0) {
    return NextResponse.json(
      { error: `Brand "${brand.name}" masih dipakai ${brand._count.parfums} parfum. Hapus parfumnya dulu.` },
      { status: 409 }
    );
  }

  await prisma.brand.delete({ where: { id } });
  revalidateCatalog();
  return NextResponse.json({ ok: true });
}
