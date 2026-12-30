import { test, expect } from "@playwright/test";


test.describe("guest shipping publik", () => {
  test("POST /api/shipping/cost body invalid → 400 (publik, bukan 401)", async ({ request }) => {
    const res = await request.post("/api/shipping/cost", {
      data: { destinationId: "abc", weightGrams: 1000, courier: "jne" },
    });
    expect(res.status()).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(typeof json.error).toBe("string");
  });

  test("POST /api/orders tanpa Idempotency-Key → 400", async ({ request }) => {
    const res = await request.post("/api/orders", {
      data: {
        recipientName: "E2E Guest",
        recipientPhone: "081234567890",
        fullAddress: "Jl. E2E Testing No. 123, RT 01 RW 02",
        provinceName: "Jawa Barat",
        cityName: "Bandung",
        districtName: "Cicendo",
        postalCode: "40171",
      },
    });
    expect(res.status()).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(json.error).toMatch(/idempotency/i);
  });

  test("POST /api/orders ber-key tapi tanpa sesi → 401", async ({ request }) => {
    const res = await request.post("/api/orders", {
      headers: { "Idempotency-Key": crypto.randomUUID() },
      data: {
        recipientName: "E2E Guest",
        recipientPhone: "081234567890",
        fullAddress: "Jl. E2E Testing No. 123, RT 01 RW 02",
        provinceName: "Jawa Barat",
        cityName: "Bandung",
        districtName: "Cicendo",
        postalCode: "40171",
      },
    });
    expect(res.status()).toBe(401);
  });
});
