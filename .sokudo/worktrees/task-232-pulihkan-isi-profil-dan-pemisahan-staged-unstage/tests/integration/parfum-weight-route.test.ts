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
import { POST } from "@/app/api/admin/parfum/route";
import { PATCH } from "@/app/api/admin/parfum/[id]/route";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";

const mockAuth = vi.mocked(auth);
const mockRevalidate = vi.mocked(revalidateCatalog);

const adminSession = { user: { id: "admin-1", role: "admin" } } as never;
const userSession = { user: { id: "user-1", role: "user" } } as never;

function slugify(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`.toLowerCase();
}

function postRequest(body: unknown, origin?: string): NextRequest {
  return new NextRequest("http://localhost/api/admin/parfum", {
    method: "POST",
    headers: origin ? { origin } : {},
    body: JSON.stringify(body),
  });
}

function patchRequest(id: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost/api/admin/parfum/${id}`, {
    method: "PATCH",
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

describe("POST /api/admin/parfum: guard", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("tanpa session → 403 tanpa sentuh DB", async () => {
    mockAuth.mockResolvedValue(null as never);
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
    const res = await POST(postRequest(validCreatePayload(brand.id)));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({
      error: "Cuma admin yang bisa nambah parfum.",
    });
    expect(await prisma.parfum.count()).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("role user → 403 tanpa sentuh DB", async () => {
    mockAuth.mockResolvedValue(userSession);
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
    const res = await POST(postRequest(validCreatePayload(brand.id)));
    expect(res.status).toBe(403);
    expect(await prisma.parfum.count()).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("origin asing → 403 Forbidden dari CSRF guard (sebelum cek auth)", async () => {
    mockAuth.mockResolvedValue(adminSession);
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
    const res = await POST(
      postRequest(validCreatePayload(brand.id), "https://evil.example"),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "Forbidden" });
    expect(await prisma.parfum.count()).toBe(0);
  });
});

describe("POST /api/admin/parfum: weightGram", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(adminSession);
  });

  it("weightGram 50001 → 400 menyebut field, DB kosong, tanpa revalidate", async () => {
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
    const res = await POST(
      postRequest(validCreatePayload(brand.id, { weightGram: 50001 })),
    );
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(json.error).toMatch(/weightGram/);
    expect(await prisma.parfum.count()).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("weightGram valid 2500 → 201 persist + revalidate sekali", async () => {
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
    const res = await POST(
      postRequest(validCreatePayload(brand.id, { weightGram: 2500 })),
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { weightGram: number };
    expect(json.weightGram).toBe(2500);
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it("tanpa weightGram → 201 dengan default 1000 (selaras DEFAULT DB)", async () => {
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
    const res = await POST(postRequest(validCreatePayload(brand.id)));
    expect(res.status).toBe(201);
    const json = (await res.json()) as { weightGram: number };
    expect(json.weightGram).toBe(1000);
  });
});

describe("PATCH /api/admin/parfum/[id]: weightGram", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(adminSession);
  });

  async function seedParfum(weightGram = 1000) {
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: slugify("brand") },
    });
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
        description: "Parfum untuk test PATCH berat.",
        price: 100000,
        volume: 100,
        weightGram,
        stock: 10,
      },
    });
  }

  it("id tidak ada → 404 tanpa revalidate", async () => {
    const res = await PATCH(patchRequest(crypto.randomUUID(), { weightGram: 2000 }), {
      params: Promise.resolve({ id: crypto.randomUUID() }),
    });
    expect(res.status).toBe(404);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it('weightGram "abc" → 400, berat lama dipertahankan, tanpa revalidate', async () => {
    const parfum = await seedParfum(1000);
    const res = await PATCH(patchRequest(parfum.id, { weightGram: "abc" }), {
      params: Promise.resolve({ id: parfum.id }),
    });
    expect(res.status).toBe(400);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.weightGram).toBe(1000);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("weightGram 0 → 400 (batas bawah 1 gram)", async () => {
    const parfum = await seedParfum(1000);
    const res = await PATCH(patchRequest(parfum.id, { weightGram: 0 }), {
      params: Promise.resolve({ id: parfum.id }),
    });
    expect(res.status).toBe(400);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("weightGram valid → 200 persist + revalidate sekali", async () => {
    const parfum = await seedParfum(1000);
    const res = await PATCH(patchRequest(parfum.id, { weightGram: 2000 }), {
      params: Promise.resolve({ id: parfum.id }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { weightGram: number };
    expect(json.weightGram).toBe(2000);
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it("PATCH parsial tanpa weightGram tidak mengubah berat lama", async () => {
    const parfum = await seedParfum(2500);
    const res = await PATCH(patchRequest(parfum.id, { price: 150000 }), {
      params: Promise.resolve({ id: parfum.id }),
    });
    expect(res.status).toBe(200);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.weightGram).toBe(2500);
    expect(after.price).toBe(150000);
  });

  it("non-admin PATCH → 403, berat tidak berubah", async () => {
    mockAuth.mockResolvedValue(userSession);
    const parfum = await seedParfum(1000);
    const res = await PATCH(patchRequest(parfum.id, { weightGram: 2000 }), {
      params: Promise.resolve({ id: parfum.id }),
    });
    expect(res.status).toBe(403);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.weightGram).toBe(1000);
  });
});
