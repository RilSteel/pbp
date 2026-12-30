import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { GET as listOrders, POST as createOrder } from "@/app/api/admin/purchase-orders/route";
import { GET as getOrder, PATCH as patchOrder } from "@/app/api/admin/purchase-orders/[id]/route";
import { POST as orderPurchaseOrder } from "@/app/api/admin/purchase-orders/[id]/order/route";
import { POST as cancelPurchaseOrder } from "@/app/api/admin/purchase-orders/[id]/cancel/route";
import { prisma } from "@/lib/prisma";
import { resetDb, seedProduct, unique } from "../helpers/db";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

function request(method: string, body?: unknown, url = "http://localhost/api/admin/purchase-orders") {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("admin purchase orders API", () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterEach(() => vi.clearAllMocks());

  it("creates a draft with name snapshots, edits only while draft, then orders it", async () => {
    const { user, brand, parfum } = await seedProduct({ quantity: 0 });
    const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "admin" } } as never);
    const payload = {
      supplierId: supplier.id,
      note: "Beli batch baru",
      items: [{ parfumId: parfum.id, qtyOrdered: 4, unitCost: 55000 }],
    };

    const createdResponse = await createOrder(request("POST", payload));
    expect(createdResponse.status).toBe(201);
    const created = await createdResponse.json();
    expect(created).toMatchObject({
      poNumber: expect.stringMatching(/^PO-\d{8}-[A-F0-9]{4}$/),
      status: "DRAFT",
      createdBy: user.id,
      items: [{ parfumId: parfum.id, parfumName: parfum.name, brandId: brand.id, brandName: brand.name, qtyOrdered: 4, qtyReceived: 0, unitCost: 55000 }],
    });

    const patch = await patchOrder(request("PATCH", { note: "Harga dikonfirmasi" }), context(created.id));
    expect(patch.status).toBe(200);
    const detail = await getOrder(request("GET", undefined, `http://localhost/api/admin/purchase-orders/${created.id}`), context(created.id));
    expect(await detail.json()).toMatchObject({ note: "Harga dikonfirmasi", items: [{ parfumName: parfum.name }] });

    const ordered = await orderPurchaseOrder(request("POST"), context(created.id));
    expect(ordered.status).toBe(200);
    expect(await ordered.json()).toMatchObject({ status: "ORDERED" });
    expect((await patchOrder(request("PATCH", { note: "Terlambat" }), context(created.id))).status).toBe(409);
    expect(await listOrders(request("GET"))).toHaveProperty("status", 200);
  });

  it("saves a manually entered perfume with a brand snapshot and can link it while draft", async () => {
    const { user, brand, parfum } = await seedProduct({ quantity: 0 });
    const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "admin" } } as never);
    const manualName = "Varian Baru Manual";
    const createdResponse = await createOrder(request("POST", {
      supplierId: supplier.id,
      items: [{ brandId: brand.id, parfumName: manualName, qtyOrdered: 3, unitCost: 72000 }],
    }));
    expect(createdResponse.status).toBe(201);
    const created = await createdResponse.json();
    expect(created.items).toMatchObject([{
      parfumId: null,
      parfumName: manualName,
      brandId: brand.id,
      brandName: brand.name,
      qtyOrdered: 3,
      unitCost: 72000,
    }]);

    const linkedResponse = await patchOrder(request("PATCH", {
      items: [{ brandId: brand.id, parfumId: parfum.id, qtyOrdered: 3, unitCost: 72000 }],
    }), context(created.id));
    expect(linkedResponse.status).toBe(200);
    expect(await linkedResponse.json()).toMatchObject({
      items: [{ parfumId: parfum.id, parfumName: parfum.name, brandId: brand.id, brandName: brand.name }],
    });
  });

  it("rejects a catalog perfume when the submitted brand does not match", async () => {
    const { user, parfum } = await seedProduct({ quantity: 0 });
    const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
    const otherBrand = await prisma.brand.create({ data: { name: unique("brand"), slug: unique("brand") } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "admin" } } as never);
    const response = await createOrder(request("POST", {
      supplierId: supplier.id,
      items: [{ brandId: otherBrand.id, parfumId: parfum.id, qtyOrdered: 1, unitCost: 100 }],
    }));
    expect(response.status).toBe(400);
    expect(await prisma.purchaseOrder.count()).toBe(0);
  });

  it("validates item bounds and duplicate parfum IDs", async () => {
    const { user, parfum } = await seedProduct({ quantity: 0 });
    const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "admin" } } as never);
    const invalid = await createOrder(request("POST", {
      supplierId: supplier.id,
      items: [
        { parfumId: parfum.id, qtyOrdered: 0, unitCost: 1 },
        { parfumId: parfum.id, qtyOrdered: 1, unitCost: 0 },
      ],
    }));
    expect(invalid.status).toBe(400);
    expect(await prisma.purchaseOrder.count()).toBe(0);
  });

  it("requires an item before ordering and permits cancellation only before receipt", async () => {
    const { user, parfum } = await seedProduct({ quantity: 0 });
    const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "admin" } } as never);
    const empty = await prisma.purchaseOrder.create({
      data: { poNumber: "PO-20261005-EE01", supplierId: supplier.id, createdBy: user.id },
    });
    expect((await orderPurchaseOrder(request("POST"), context(empty.id))).status).toBe(400);

    const draft = await prisma.purchaseOrder.create({
      data: {
        poNumber: "PO-20261005-EE02",
        supplierId: supplier.id,
        createdBy: user.id,
        items: { create: { parfumId: parfum.id, parfumName: parfum.name, qtyOrdered: 1, unitCost: 1 } },
      },
    });
    expect((await cancelPurchaseOrder(request("POST"), context(draft.id))).status).toBe(200);
    expect((await cancelPurchaseOrder(request("POST"), context(draft.id))).status).toBe(409);
  });

  it.each([
    { label: "tanpa sesi", session: null },
    { label: "role user", session: { user: { id: "user-1", role: "user" } } },
  ])("blocks $label from purchase order routes", async ({ session }) => {
    vi.mocked(auth).mockResolvedValue(session as never);
    const routeRequest = request("POST", { supplierId: "x", items: [] });
    const responses = await Promise.all([
      listOrders(request("GET")),
      createOrder(routeRequest),
      getOrder(request("GET"), context("x")),
      patchOrder(request("PATCH", { note: "x" }), context("x")),
      orderPurchaseOrder(request("POST"), context("x")),
      cancelPurchaseOrder(request("POST"), context("x")),
    ]);
    expect(responses.map((response) => response.status)).toEqual([403, 403, 403, 403, 403, 403]);
    expect(await prisma.purchaseOrder.count()).toBe(0);
  });
});
