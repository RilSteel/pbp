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
import { POST } from "@/app/api/reviews/route";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";

const mockAuth = vi.mocked(auth);
const mockRevalidate = vi.mocked(revalidateCatalog);

function postReview(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/reviews", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function reviewPayload(parfumId: string, text = "Review asli minimal sepuluh karakter.") {
  return { parfumId, rating: 5, text };
}

async function seedUserWithParfums(count: number) {
  const user = await prisma.user.create({
    data: { email: `${unique("reviewer")}@test.dev`, name: "Reviewer" },
  });
  const brand = await prisma.brand.create({
    data: { name: unique("Brand"), slug: unique("brand").toLowerCase() },
  });
  const parfums = [];
  for (let i = 0; i < count; i++) {
    parfums.push(
      await prisma.parfum.create({
        data: {
          name: unique("Parfum Review"),
          slug: unique("parfum-review").toLowerCase(),
          brandId: brand.id,
          rating: 0,
          longevityLabel: "Sedang (5–8 jam)",
          emoji: "🧴",
          bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
          concentration: "Eau de Parfum (EDP): 10–20%",
          sillage: "Sedang",
          gender: "UNISEX",
          description: "Parfum untuk test review unik dan anti-spam.",
          price: 100000,
          volume: 100,
          stock: 10,
        },
      })
    );
  }
  return { user, parfums };
}

describe("POST /api/reviews: auth & validasi dasar", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("anon (tanpa sesi) → 401, review tidak tersimpan", async () => {
    mockAuth.mockResolvedValue(null as never);
    const { parfums } = await seedUserWithParfums(1);

    const res = await POST(postReview(reviewPayload(parfums[0].id)));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Harus login buat nulis review." });
    expect(await prisma.review.count()).toBe(0);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("review valid → 201 + tersimpan sekali + revalidateCatalog dipanggil", async () => {
    const { user, parfums } = await seedUserWithParfums(1);
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);

    const res = await POST(postReview(reviewPayload(parfums[0].id)));

    expect(res.status).toBe(201);
    const json = (await res.json()) as { userId: string; rating: number };
    expect(json.userId).toBe(user.id);
    expect(json.rating).toBe(5);
    expect(await prisma.review.count()).toBe(1);
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/reviews: unik selamanya (anti duplikat)", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("review kedua dengan triple (user, order, parfum) sama → 409, bukan 500", async () => {
    const { user, parfums } = await seedUserWithParfums(1);
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const payload = reviewPayload(parfums[0].id);

    const first = await POST(postReview(payload));
    expect(first.status).toBe(201);

    const second = await POST(postReview(payload));
    expect(second.status).toBe(409);
    const json = (await second.json()) as { error: string };
    expect(json.error).toMatch(/sudah|duplikat/i);

    expect(await prisma.review.count()).toBe(1);
  });
});

describe("POST /api/reviews: rate-limit 5 review/jam per user", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("burst ke-6 dalam sejam → 429, lima pertama tetap 201", async () => {
    const { user, parfums } = await seedUserWithParfums(6);
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);

    for (let i = 0; i < 5; i++) {
      const res = await POST(postReview(reviewPayload(parfums[i].id)));
      expect(res.status).toBe(201);
    }

    const burst = await POST(postReview(reviewPayload(parfums[5].id)));
    expect(burst.status).toBe(429);
    const json = (await burst.json()) as { error: string };
    expect(json.error).toMatch(/banyak|nanti|batas/i);

    expect(await prisma.review.count()).toBe(5);
    expect(mockRevalidate).toHaveBeenCalledTimes(5);
  });
});
