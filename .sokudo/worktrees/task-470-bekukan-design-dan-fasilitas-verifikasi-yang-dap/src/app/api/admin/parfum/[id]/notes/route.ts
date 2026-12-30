import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

const VALID_POSITIONS = ["TOP", "MIDDLE", "BASE"] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah notes parfum." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.parfum.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
  }

  const body = await request.json();
  const { notes } = body as { notes?: Array<{ noteId: string; position: string }> };

  if (!Array.isArray(notes)) {
    return NextResponse.json({ error: "notes wajib array." }, { status: 400 });
  }

  for (const n of notes) {
    if (!n.noteId || !VALID_POSITIONS.includes(n.position as typeof VALID_POSITIONS[number])) {
      return NextResponse.json(
        { error: `Setiap note wajib punya noteId dan position (TOP/MIDDLE/BASE).` },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.parfumNote.deleteMany({ where: { parfumId: id } });
    if (notes.length > 0) {
      await tx.parfumNote.createMany({
        data: notes.map((n) => ({
          parfumId: id,
          noteId: n.noteId,
          position: n.position as "TOP" | "MIDDLE" | "BASE",
        })),
      });
    }
  });

  revalidateCatalog();
  return NextResponse.json({ ok: true });
}
