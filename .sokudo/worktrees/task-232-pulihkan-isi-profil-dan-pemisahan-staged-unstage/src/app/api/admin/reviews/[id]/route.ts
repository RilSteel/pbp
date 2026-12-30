import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa hapus review." }, { status: 403 });
  }

  const { id } = await params;

  const existing = await prisma.review.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Review gak ketemu." }, { status: 404 });
  }

  await prisma.review.delete({ where: { id } });

  revalidateCatalog();
  logSecurityEvent("admin", "review dihapus", {
    adminId: session.user.id,
    reviewId: id,
    parfumId: existing.parfumId,
    authorId: existing.userId,
  });
  return NextResponse.json({ ok: true });
}
