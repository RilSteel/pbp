import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parfumUpdateSchema } from "@/lib/validation";
import type { Prisma } from "@prisma/client";
import { revalidateCatalog } from "@/lib/revalidate";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah parfum." }, { status: 403 });
  }

  const { id } = await params;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request bukan JSON valid." },
      { status: 400 }
    );
  }
  if (typeof raw === "object" && raw !== null && "stock" in raw) {
    return NextResponse.json(
      { error: "Stok tidak bisa diubah lewat sini. Gunakan Penyesuaian stok di halaman edit parfum." },
      { status: 400 }
    );
  }

  const parsed = parfumUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const message =
      first && first.path.length > 0
        ? `${String(first.path[0])}: ${first.message}`
        : first?.message ?? "Data tidak valid.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const existing = await prisma.parfum.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
  }

  const {
    name, slug, brandId, gender, concentration, sillage, projection,
    longevityLabel, year, description, dupeInfo, imageUrl,
    price, volume, weightGram,
  } = parsed.data;

  if (slug && slug !== existing.slug) {
    const slugTaken = await prisma.parfum.findUnique({ where: { slug } });
    if (slugTaken) {
      return NextResponse.json(
        { error: `Slug "${slug}" udah kepake parfum lain.` },
        { status: 409 }
      );
    }
  }

  const data: Prisma.ParfumUncheckedUpdateInput = {};
  if (name !== undefined) data.name = name;
  if (slug !== undefined) data.slug = slug;
  if (brandId !== undefined) data.brandId = brandId;
  if (gender !== undefined) data.gender = gender;
  if (concentration !== undefined) data.concentration = concentration;
  if (sillage !== undefined) data.sillage = sillage;
  if (projection !== undefined) data.projection = projection;
  if (longevityLabel !== undefined) data.longevityLabel = longevityLabel;
  if (year !== undefined) data.year = year;
  if (description !== undefined) data.description = description;
  if (dupeInfo !== undefined) data.dupeInfo = dupeInfo ?? null;
  if (price !== undefined) data.price = price;
  if (volume !== undefined) data.volume = volume;
  if (weightGram !== undefined) data.weightGram = weightGram;
  if (imageUrl !== undefined) data.imageUrl = imageUrl ?? null;

  const parfum = await prisma.parfum.update({
    where: { id },
    data,
  });

  revalidateCatalog();
  return NextResponse.json(parfum);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa hapus parfum." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.parfum.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
  }

  await prisma.parfum.delete({ where: { id } });

  revalidateCatalog();
  logSecurityEvent("admin", "parfum dihapus", {
    adminId: session.user.id,
    parfumId: id,
    name: existing.name,
  });
  return NextResponse.json({ ok: true });
}
