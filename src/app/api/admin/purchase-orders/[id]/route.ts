import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody, purchaseOrderUpdateSchema } from "@/lib/validation";
import { isAdminRole } from "@/lib/roles";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa melihat purchase order." }, { status: 403 });
  }

  const { id } = await params;
  const order = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: { supplier: true, items: { include: { parfum: true } }, receipts: { include: { items: true } } },
  });
  if (!order) return NextResponse.json({ error: "Purchase order gak ketemu." }, { status: 404 });
  return NextResponse.json(order);
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa mengubah purchase order." }, { status: 403 });
  }

  const parsed = await parseBody(request, purchaseOrderUpdateSchema);
  if (!parsed.ok) return parsed.response;
  const { id } = await params;
  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT "id", "status" FROM "purchase_orders" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) return { kind: "missing" as const };
    if (locked[0].status !== "DRAFT") return { kind: "locked" as const };

    if (parsed.data.supplierId) {
      const supplier = await tx.supplier.findUnique({ where: { id: parsed.data.supplierId } });
      if (!supplier) return { kind: "supplier-missing" as const };
      if (!supplier.isActive) return { kind: "supplier-inactive" as const };
    }

    let itemCreates;
    if (parsed.data.items) {
      const parfumIds = parsed.data.items.flatMap((item) => item.parfumId ? [item.parfumId] : []);
      const parfums = await tx.parfum.findMany({
        where: { id: { in: parfumIds } },
        select: { id: true, name: true, brandId: true },
      });
      const parfumsById = new Map(parfums.map((parfum) => [parfum.id, parfum]));
      if (parfumsById.size !== parfumIds.length) return { kind: "parfum-missing" as const };
      const brandIds = [...new Set(parsed.data.items.map((item) => item.brandId ?? (item.parfumId ? parfumsById.get(item.parfumId)?.brandId : undefined)).filter((brandId): brandId is string => Boolean(brandId)))];
      const brands = await tx.brand.findMany({ where: { id: { in: brandIds } }, select: { id: true, name: true } });
      const brandsById = new Map(brands.map((brand) => [brand.id, brand]));
      if (brandsById.size !== brandIds.length) return { kind: "brand-missing" as const };
      const itemKeys = new Set<string>();
      itemCreates = [];
      for (const item of parsed.data.items) {
        const parfum = item.parfumId ? parfumsById.get(item.parfumId) : undefined;
        const brandId = item.brandId ?? parfum?.brandId;
        const brand = brandId ? brandsById.get(brandId) : undefined;
        if (!brand) return { kind: "brand-missing" as const };
        if (parfum && parfum.brandId !== brand.id) return { kind: "brand-mismatch" as const };
        const parfumName = parfum?.name ?? item.parfumName!.trim();
        const key = `${brand.id}:${parfumName.toLocaleLowerCase("id-ID")}`;
        if (itemKeys.has(key)) return { kind: "duplicate-item" as const };
        itemKeys.add(key);
        itemCreates.push({ ...item, parfumId: parfum?.id ?? null, parfumName, brandId: brand.id, brandName: brand.name });
      }
      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
      await tx.purchaseOrderItem.createMany({ data: itemCreates.map((item) => ({ ...item, purchaseOrderId: id })) });
    }

    const order = await tx.purchaseOrder.update({
      where: { id },
      data: {
        ...(parsed.data.supplierId ? { supplierId: parsed.data.supplierId } : {}),
        ...(parsed.data.note !== undefined ? { note: parsed.data.note } : {}),
      },
      include: { supplier: true, items: true },
    });
    return { kind: "ok" as const, order };
  });

  if (outcome.kind === "missing") return NextResponse.json({ error: "Purchase order gak ketemu." }, { status: 404 });
  if (outcome.kind === "locked") return NextResponse.json({ error: "Hanya PO DRAFT yang bisa diubah." }, { status: 409 });
  if (outcome.kind === "supplier-missing") return NextResponse.json({ error: "Supplier gak ketemu." }, { status: 404 });
  if (outcome.kind === "supplier-inactive") return NextResponse.json({ error: "Supplier nonaktif tidak bisa dipakai." }, { status: 409 });
  if (outcome.kind === "brand-missing") return NextResponse.json({ error: "Satu atau lebih brand tidak ditemukan." }, { status: 404 });
  if (outcome.kind === "parfum-missing") return NextResponse.json({ error: "Satu atau lebih parfum tidak ditemukan." }, { status: 404 });
  if (outcome.kind === "brand-mismatch") return NextResponse.json({ error: "Brand item tidak cocok dengan brand parfum katalog." }, { status: 400 });
  if (outcome.kind === "duplicate-item") return NextResponse.json({ error: "Satu parfum hanya boleh muncul sekali." }, { status: 400 });
  return NextResponse.json(outcome.order);
}
