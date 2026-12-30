import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody, supplierCreateSchema } from "@/lib/validation";
import { isAdminRole } from "@/lib/roles";

export async function GET(request: NextRequest) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa melihat supplier." }, { status: 403 });
  }

  const suppliers = await prisma.supplier.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] });
  return NextResponse.json(suppliers);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa membuat supplier." }, { status: 403 });
  }

  const parsed = await parseBody(request, supplierCreateSchema);
  if (!parsed.ok) return parsed.response;

  const supplier = await prisma.supplier.create({ data: parsed.data });
  return NextResponse.json(supplier, { status: 201 });
}
