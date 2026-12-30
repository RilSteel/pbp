import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah accord parfum." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.parfum.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
  }

  const body = await request.json();
  const { accords } = body as { accords?: Array<{ tagId: string; order: number }> };

  if (!Array.isArray(accords)) {
    return NextResponse.json({ error: "accords wajib array." }, { status: 400 });
  }

  for (const a of accords) {
    if (!a.tagId || typeof a.order !== "number" || a.order < 0) {
      return NextResponse.json(
        { error: `Setiap accord wajib punya tagId dan order (>= 0).` },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.parfumAccord.deleteMany({ where: { parfumId: id } });
    if (accords.length > 0) {
      await tx.parfumAccord.createMany({
        data: accords.map((a) => ({
          parfumId: id,
          tagId: a.tagId,
          order: a.order,
        })),
      });
    }
  });

  revalidateCatalog();
  return NextResponse.json({ ok: true });
}
