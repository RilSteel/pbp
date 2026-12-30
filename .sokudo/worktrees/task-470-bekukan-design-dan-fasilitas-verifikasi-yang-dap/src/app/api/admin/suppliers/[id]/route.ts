import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody, supplierUpdateSchema } from "@/lib/validation";
import { isAdminRole } from "@/lib/roles";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa mengubah supplier." }, { status: 403 });
  }

  const parsed = await parseBody(request, supplierUpdateSchema);
  if (!parsed.ok) return parsed.response;
  const { id } = await params;
  const existing = await prisma.supplier.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Supplier gak ketemu." }, { status: 404 });

  const supplier = await prisma.supplier.update({ where: { id }, data: parsed.data });
  return NextResponse.json(supplier);
}
