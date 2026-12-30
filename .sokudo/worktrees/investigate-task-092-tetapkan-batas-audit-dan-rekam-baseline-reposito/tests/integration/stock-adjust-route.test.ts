import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

import { auth } from "@/auth";
import { revalidateCatalog } from "@/lib/revalidate";
import { POST as CREATE } from "@/app/api/admin/parfum/route";
import { PATCH } from "@/app/api/admin/parfum/[id]/route";
import { POST as ADJUST } from "@/app/api/admin/parfum/[id]/adjust/route";
import { GET as MOVEMENTS } from "@/app/api/admin/parfum/[id]/movements/route";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";

const mockAuth = vi.mocked(auth);
const mockRevalidate = vi.mocked(revalidateCatalog);

const adminSession = { user: { id: "admin-1", role: "admin" } } as never;
const userSession = { user: { id: "user-1", role: "user" } } as never;

function slugify(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`.toLowerCase();
}

function adjustRequest(id: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost/api/admin/parfum/${id}/adjust`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function movementsRequest(id: string, query = ""): NextRequest {
  return new NextRequest(`http://localhost/api/admin/parfum/${id}/movements${query}`, {
    method: "GET",
  });
}

function patchRequest(id: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost/api/admin/parfum/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

function createRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/admin/parfum", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function validCreatePayload(brandId: string, overrides: Record<string, unknown> = {}) {
  return {
    name: unique("Parfum Route"),
    slug: slugify("parfum-route"),
    brandId,
    gender: "UNISEX",
    concentration: "Eau de Parfum (EDP): 10–20%",
    sillage: "Sedang",
    projection: "Sedang",
    longevityLabel: "Sedang (5–8 jam)",
    description: "Parfum untuk test route admin minimal 10 karakter.",
    stock: 10,
    ...overrides,
  };
}

async function seedBrand() {
  return prisma.brand.create({
    data: { name: unique("Brand"), slug: slugify("brand") },
  });
}

async function seedParfum(stock = 10) {
  const brand = await seedBrand();
  return prisma.parfum.create({
    data: {
      name: unique("Parfum"),
      slug: slugify("parfum"),
      brandId: brand.id,
      rating: 0,
      longevityLabel: "Sedang (5–8 jam)",
      emoji: "🧴",
      bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
      concentration: "Eau de Parfum (EDP): 10–20%",
      sillage: "Sedang",
      gender: "UNISEX",
      description: "Parfum untuk test adjust stok.",
      price: 100000,
      volume: 100,
      stock,
    },
  });
}

const paramsFor = (id: string) => ({ params: Promise.resolve({ id }) });
const LONG_REASON = "Koreksi hasil opname gudang akhir bulan";

describe("POST /api/admin/parfum/[id]/adjust: guard + validasi", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("tanpa session → 403 tanpa movement", async () => {
    mockAuth.mockResolvedValue(null as never);
    const parfum = await seedParfum(10);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "delta", delta: 2, reason: LONG_REASON }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(403);
    expect(await prisma.stockMovement.count({ where: { parfumId: parfum.id } })).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("role user → 403 tanpa movement", async () => {
    mockAuth.mockResolvedValue(userSession);
    const parfum = await seedParfum(10);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "delta", delta: 2, reason: LONG_REASON }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(403);
    expect(await prisma.stockMovement.count({ where: { parfumId: parfum.id } })).toBe(0);
  });

  it("parfum tidak ada → 404", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const id = crypto.randomUUID();
    const res = await ADJUST(
      adjustRequest(id, { mode: "delta", delta: 2, reason: LONG_REASON }),
      paramsFor(id)
    );
    expect(res.status).toBe(404);
  });

  it("reason pendek (< 10) → 400 tanpa movement", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const parfum = await seedParfum(10);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "delta", delta: 2, reason: "pendek" }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(400);
    expect(await prisma.stockMovement.count({ where: { parfumId: parfum.id } })).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("hasil negatif → 400 tanpa movement (rollback)", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const parfum = await seedParfum(3);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "delta", delta: -10, reason: LONG_REASON }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(400);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(3);
    expect(await prisma.stockMovement.count({ where: { parfumId: parfum.id } })).toBe(0);
  });

  it("mode target sama dengan stok → 400 tanpa movement", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const parfum = await seedParfum(10);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "target", targetStock: 10, reason: LONG_REASON }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(400);
    expect(await prisma.stockMovement.count({ where: { parfumId: parfum.id } })).toBe(0);
  });
});

describe("POST /api/admin/parfum/[id]/adjust: sukses", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(adminSession);
  });

  it("mode delta +3 → 200, stok 13, movement ADJUSTMENT createdBy admin", async () => {
    const parfum = await seedParfum(10);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "delta", delta: 3, reason: LONG_REASON }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { stock: number; movement: { delta: number; stockAfter: number; type: string; createdBy: string } };
    expect(json.stock).toBe(13);
    expect(json.movement.delta).toBe(3);
    expect(json.movement.stockAfter).toBe(13);
    expect(json.movement.type).toBe("ADJUSTMENT");
    expect(json.movement.createdBy).toBe("admin-1");
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(13);
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it("mode target 7 dari 10 → 200, delta -3 tercatat", async () => {
    const parfum = await seedParfum(10);
    const res = await ADJUST(
      adjustRequest(parfum.id, { mode: "target", targetStock: 7, reason: "Penyesuaian ke hasil opname tim" }),
      paramsFor(parfum.id)
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { stock: number; movement: { delta: number; stockAfter: number } };
    expect(json.stock).toBe(7);
    expect(json.movement.delta).toBe(-3);
    expect(json.movement.stockAfter).toBe(7);
  });
});

describe("PATCH /api/admin/parfum/[id]: stok dikunci", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(adminSession);
  });

  it("body bawa key stock → 400, stok tidak berubah, tanpa movement", async () => {
    const parfum = await seedParfum(10);
    const res = await PATCH(patchRequest(parfum.id, { stock: 99 }), paramsFor(parfum.id));
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(json.error).toMatch(/Penyesuaian stok/);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(10);
    expect(await prisma.stockMovement.count({ where: { parfumId: parfum.id } })).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("PATCH field lain tetap 200 dan stok tidak berubah", async () => {
    const parfum = await seedParfum(10);
    const res = await PATCH(patchRequest(parfum.id, { price: 150000 }), paramsFor(parfum.id));
    expect(res.status).toBe(200);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.price).toBe(150000);
    expect(after.stock).toBe(10);
  });
});

describe("GET /api/admin/parfum/[id]/movements", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("non-admin → 403", async () => {
    mockAuth.mockResolvedValue(userSession);
    const parfum = await seedParfum(10);
    const res = await MOVEMENTS(movementsRequest(parfum.id), paramsFor(parfum.id));
    expect(res.status).toBe(403);
  });

  it("urut seq DESC dan pageSize dibatasi 100", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const parfum = await seedParfum(10);
    await ADJUST(adjustRequest(parfum.id, { mode: "delta", delta: 3, reason: LONG_REASON }), paramsFor(parfum.id));
    await ADJUST(adjustRequest(parfum.id, { mode: "delta", delta: -1, reason: LONG_REASON }), paramsFor(parfum.id));

    const res = await MOVEMENTS(movementsRequest(parfum.id), paramsFor(parfum.id));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { items: { seq: number; delta: number }[]; page: number; pageSize: number; total: number };
    expect(json.total).toBe(2);
    expect(json.items).toHaveLength(2);
    expect(json.items.map((i) => i.delta)).toEqual([-1, 3]);
    expect(json.items[0].seq).toBeGreaterThan(json.items[1].seq);

    const capped = await MOVEMENTS(movementsRequest(parfum.id, "?pageSize=500"), paramsFor(parfum.id));
    const cappedJson = (await capped.json()) as { pageSize: number };
    expect(cappedJson.pageSize).toBe(100);
  });

  it("parfum tidak ada → 404", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const id = crypto.randomUUID();
    const res = await MOVEMENTS(movementsRequest(id), paramsFor(id));
    expect(res.status).toBe(404);
  });
});

describe("POST /api/admin/parfum: opening balance", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(adminSession);
  });

  it("create menulis 1 baris OPENING_BALANCE (termasuk stok 0)", async () => {
    const brand = await seedBrand();
    const res = await CREATE(createRequest(validCreatePayload(brand.id, { stock: 0 })));
    expect(res.status).toBe(201);
    const json = (await res.json()) as { id: string; stock: number };
    expect(json.stock).toBe(0);
    const moves = await prisma.stockMovement.findMany({ where: { parfumId: json.id } });
    expect(moves).toHaveLength(1);
    expect(moves[0].type).toBe("OPENING_BALANCE");
    expect(moves[0].delta).toBe(0);
    expect(moves[0].stockAfter).toBe(0);
    expect(moves[0].createdBy).toBe("admin-1");
  });
});
