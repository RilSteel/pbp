import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeParfumRating } from "@/lib/parfum-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa hapus review." }, { status: 403 });
  }

  const { id } = await params;

  const existing = await prisma.review.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Review gak ketemu." }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id } });
    await recomputeParfumRating(existing.parfumId, tx);
  });

  revalidateCatalog();
  logSecurityEvent("admin", "review dihapus", {
    adminId: session.user.id,
    reviewId: id,
    parfumId: existing.parfumId,
    authorId: existing.userId,
  });
  return NextResponse.json({ ok: true });
}
