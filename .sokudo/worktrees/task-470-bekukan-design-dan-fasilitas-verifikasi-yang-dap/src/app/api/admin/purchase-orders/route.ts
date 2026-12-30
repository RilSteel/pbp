import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody, purchaseOrderCreateSchema } from "@/lib/validation";
import { isAdminRole } from "@/lib/roles";

function makePoNumber() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `PO-${date}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa melihat purchase order." }, { status: 403 });
  }

  const orders = await prisma.purchaseOrder.findMany({
    include: { supplier: true, items: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(orders);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa membuat purchase order." }, { status: 403 });
  }

  const parsed = await parseBody(request, purchaseOrderCreateSchema);
  if (!parsed.ok) return parsed.response;

  const supplier = await prisma.supplier.findUnique({ where: { id: parsed.data.supplierId } });
  if (!supplier) return NextResponse.json({ error: "Supplier gak ketemu." }, { status: 404 });
  if (!supplier.isActive) return NextResponse.json({ error: "Supplier nonaktif tidak bisa dipakai." }, { status: 409 });

  const parfumIds = parsed.data.items.flatMap((item) => item.parfumId ? [item.parfumId] : []);
  const parfums = await prisma.parfum.findMany({
    where: { id: { in: parfumIds } },
    select: { id: true, name: true, brandId: true },
  });
  const parfumsById = new Map(parfums.map((parfum) => [parfum.id, parfum]));
  if (parfumsById.size !== parfumIds.length) return NextResponse.json({ error: "Satu atau lebih parfum tidak ditemukan." }, { status: 404 });

  const brandIds = [...new Set(parsed.data.items.map((item) => item.brandId ?? (item.parfumId ? parfumsById.get(item.parfumId)?.brandId : undefined)).filter((id): id is string => Boolean(id)))];
  const brands = await prisma.brand.findMany({ where: { id: { in: brandIds } }, select: { id: true, name: true } });
  const brandsById = new Map(brands.map((brand) => [brand.id, brand]));
  if (brandsById.size !== brandIds.length) return NextResponse.json({ error: "Satu atau lebih brand tidak ditemukan." }, { status: 404 });

  const itemKeys = new Set<string>();
  const itemCreates = [];
  for (const item of parsed.data.items) {
    const parfum = item.parfumId ? parfumsById.get(item.parfumId) : undefined;
    const brandId = item.brandId ?? parfum?.brandId;
    const brand = brandId ? brandsById.get(brandId) : undefined;
    if (!brand) return NextResponse.json({ error: "Brand item tidak ditemukan." }, { status: 404 });
    if (parfum && parfum.brandId !== brand.id) {
      return NextResponse.json({ error: "Brand item tidak cocok dengan brand parfum katalog." }, { status: 400 });
    }
    const parfumName = parfum?.name ?? item.parfumName!.trim();
    const key = `${brand.id}:${parfumName.toLocaleLowerCase("id-ID")}`;
    if (itemKeys.has(key)) return NextResponse.json({ error: "Satu parfum hanya boleh muncul sekali." }, { status: 400 });
    itemKeys.add(key);
    itemCreates.push({ ...item, parfumId: parfum?.id ?? null, parfumName, brandId: brand.id, brandName: brand.name });
  }

  const order = await prisma.purchaseOrder.create({
    data: {
      poNumber: makePoNumber(),
      supplierId: supplier.id,
      createdBy: session.user.id,
      note: parsed.data.note ?? null,
      items: {
        create: itemCreates,
      },
    },
    include: { supplier: true, items: true },
  });
  return NextResponse.json(order, { status: 201 });
}
