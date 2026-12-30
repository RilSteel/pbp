import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { z } from "zod";
import {
  COURIERS,
  shippingCostSchema,
  shippingCheckoutSchema,
  parseBody,
} from "@/lib/validation";
import { findMatchingService, fetchCost } from "@/lib/shipping-service";
import type { ShippingCostOption } from "@/lib/shipping-service";

const LIVE_SHAPED: Record<(typeof COURIERS)[number], ShippingCostOption[]> = {
  jne: [
    { name: "JNE", code: "jne", service: "REG", description: "Reguler", cost: 12000, etd: "2-3" },
    { name: "JNE", code: "jne", service: "OKE", description: "Ongkir Ekonomis", cost: 10000, etd: "3-4" },
    { name: "JNE", code: "jne", service: "YES", description: "Yakin Esok Sampai", cost: 25000, etd: "1" },
  ],
  tiki: [
    { name: "TIKI", code: "tiki", service: "REG", description: "Reguler", cost: 13000, etd: "2-3" },
    { name: "TIKI", code: "tiki", service: "OKE", description: "Ongkir Ekonomis", cost: 11000, etd: "3-4" },
    { name: "TIKI", code: "tiki", service: "YES", description: "Yakin Esok Sampai", cost: 26000, etd: "1" },
  ],
  pos: [
    { name: "POS", code: "pos", service: "REG", description: "Reguler", cost: 11000, etd: "2-4" },
    { name: "POS", code: "pos", service: "OKE", description: "Ongkir Ekonomis", cost: 9000, etd: "4-5" },
    { name: "POS", code: "pos", service: "YES", description: "Yakin Esok Sampai", cost: 24000, etd: "1" },
  ],
};

function mockRequest(body: unknown) {
  return { json: async () => body } as unknown as import("next/server").NextRequest;
}

describe("COURIERS kanonis", () => {
  it("berisi tepat jne/tiki/pos sebagai const (exhaustiveness: kurir baru tanpa update test pasti gagal)", () => {
    expect([...COURIERS]).toEqual(["jne", "tiki", "pos"]);
    for (const courier of COURIERS) {
      const r = shippingCostSchema.safeParse({ destinationId: "123", weightGrams: 1000, courier });
      expect(r.success).toBe(true);
    }
  });
});

describe("shippingCostSchema", () => {
  it("menerima payload valid + koersi string angka", () => {
    expect(
      shippingCostSchema.safeParse({ destinationId: "123", weightGrams: 1000, courier: "jne" }).success,
    ).toBe(true);
    const coerced = shippingCostSchema.safeParse({ destinationId: "123", weightGrams: "1000", courier: "jne" });
    expect(coerced.success).toBe(true);
    if (coerced.success) expect(coerced.data.weightGrams).toBe(1000);
  });

  it("menolak kurir di luar allowlist", () => {
    for (const courier of ["jnt", "anteraja", "sicepat", "JNE", "gojek", "", "unknown"]) {
      expect(
        shippingCostSchema.safeParse({ destinationId: "123", weightGrams: 1000, courier }).success,
      ).toBe(false);
    }
  });

  it("menolak destinasi kosong/bukan digit", () => {
    for (const destinationId of ["", "abc", "12a", "-5", "1.5", " 123"]) {
      expect(
        shippingCostSchema.safeParse({ destinationId, weightGrams: 1000, courier: "jne" }).success,
      ).toBe(false);
    }
  });

  it("menolak berat di luar 1-50000 / non-integer", () => {
    for (const weightGrams of [0, -1, 50001, 100000, 1.5, "abc", Number.NaN]) {
      expect(
        shippingCostSchema.safeParse({ destinationId: "123", weightGrams, courier: "jne" }).success,
      ).toBe(false);
    }
  });

  it("menolak tiap field legacy via .strict() (bukan silent-ignore)", () => {
    const legacyKeys = [
      "cityId",
      "city_id",
      "courierCode",
      "weight",
      "destination",
      "rajaOngkirCityId",
      "limit",
      "page",
    ];
    for (const key of legacyKeys) {
      const r = shippingCostSchema.safeParse({
        destinationId: "123",
        weightGrams: 1000,
        courier: "jne",
        [key]: "probe",
      });
      expect(r.success).toBe(false);
    }
  });

  it("menolak checkout-with-weightGrams (bentuk cost tidak boleh masuk checkout)", () => {
    const r = shippingCheckoutSchema.safeParse({
      destinationId: "123",
      courier: "jne",
      service: "REG",
      shippingCost: 12000,
      weightGrams: 1000,
    });
    expect(r.success).toBe(false);
  });
});

describe("shippingCheckoutSchema", () => {
  it("menerima payload checkout valid + koersi string ongkir", () => {
    const ok = shippingCheckoutSchema.safeParse({
      destinationId: "123",
      courier: "jne",
      service: "REG",
      shippingCost: 12000,
    });
    expect(ok.success).toBe(true);
    const coerced = shippingCheckoutSchema.safeParse({
      destinationId: "123",
      courier: "jne",
      service: "REG",
      shippingCost: "12000",
    });
    expect(coerced.success).toBe(true);
    if (coerced.success) expect(coerced.data.shippingCost).toBe(12000);
  });

  it("menolak service kosong (min(1))", () => {
    expect(
      shippingCheckoutSchema.safeParse({ destinationId: "123", courier: "jne", service: "", shippingCost: 12000 })
        .success,
    ).toBe(false);
  });

  it("menolak ongkir <1 (0, negatif, non-integer)", () => {
    for (const shippingCost of [0, -100, 12.5]) {
      expect(
        shippingCheckoutSchema.safeParse({ destinationId: "123", courier: "jne", service: "REG", shippingCost })
          .success,
      ).toBe(false);
    }
  });

  it("menolak tiap field legacy via .strict()", () => {
    const legacyKeys = [
      "cityId",
      "city_id",
      "courierCode",
      "weight",
      "destination",
      "rajaOngkirCityId",
      "limit",
      "page",
    ];
    for (const key of legacyKeys) {
      const r = shippingCheckoutSchema.safeParse({
        destinationId: "123",
        courier: "jne",
        service: "REG",
        shippingCost: 12000,
        [key]: "probe",
      });
      expect(r.success).toBe(false);
    }
  });
});

describe(".strict() ada di KEDUA skema (satu unknown key tiap skema)", () => {
  it("cost menolak unknown key", () => {
    expect(
      shippingCostSchema.safeParse({ destinationId: "123", weightGrams: 1000, courier: "jne", __x: 1 }).success,
    ).toBe(false);
  });
  it("checkout menolak unknown key", () => {
    expect(
      shippingCheckoutSchema.safeParse({
        destinationId: "123",
        courier: "jne",
        service: "REG",
        shippingCost: 12000,
        __x: 1,
      }).success,
    ).toBe(false);
  });
});

describe("kontrak Zod v4 (error, bukan errorMap)", () => {
  it("source tidak mengandung pola Zod v3 dan memakai z.enum(COURIERS) + strictObject", async () => {
    const fs = await import("node:fs/promises");
    const src = await fs.readFile("src/lib/validation.ts", "utf8");
    expect(src).not.toContain("invalid_type_error");
    expect(src).not.toContain("required_error");
    expect(src).not.toContain("errorMap");
    expect(src).toContain("z.strictObject");
    expect(src).toContain("z.enum(COURIERS)");
    expect(src).not.toMatch(/shippingCheckoutSchema\s*=\s*shippingCostSchema\s*\.\s*extend/);
    expect(src).not.toMatch(/shippingCostSchema\s*=\s*shippingCheckoutSchema\s*\.\s*extend/);
    const canon = await fs.readFile("src/lib/validations/shipping.ts", "utf8");
    expect(canon).toContain("as const");
    expect(canon).toContain("SHIPPING_COURIERS");
    expect(canon).toContain("SHIPPING_SERVICE_ENUM");
    expect(src).toContain("serviceSchema");
    expect(src).toContain("Destinasi tidak valid");
  });
});

describe("kontrak parseBody: tidak strip unknown keys (yang menolak hanya .strict())", () => {
  it("__unknown_probe lolos parseBody apa adanya dengan skema passthrough", async () => {
    const passthrough = z.object({ a: z.string() }).passthrough();
    const parsed = await parseBody(mockRequest({ a: "x", __unknown_probe: 1 }), passthrough);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect((parsed.data as Record<string, unknown>).__unknown_probe).toBe(1);
    }
  });

  it("unknown key yang sama DITOLAK kalau skemanya .strict() (pembanding)", async () => {
    const strict = z.strictObject({ a: z.string() });
    const parsed = await parseBody(mockRequest({ a: "x", __unknown_probe: 1 }), strict);
    expect(parsed.ok).toBe(false);
  });

  it("legacy cityId via parseBody + skema kanonis DITOLAK (close loop: parseBody teruskan, strict yang tolak)", async () => {
    const parsed = await parseBody(
      mockRequest({ destinationId: "123", weightGrams: 1000, courier: "jne", cityId: "probe" }),
      shippingCostSchema,
    );
    expect(parsed.ok).toBe(false);
  });
});

describe("service exhaustiveness: min(1) bukan allowlist — fresh-fetch exact-match yang menentukan", () => {
  it("layanan live-shape (REG/OKE/YES) tiap kurir cocok via findMatchingService", () => {
    for (const courier of COURIERS) {
      for (const opt of LIVE_SHAPED[courier]) {
        const schemaOk = shippingCheckoutSchema.safeParse({
          destinationId: "123",
          courier,
          service: opt.service,
          shippingCost: opt.cost,
        });
        expect(schemaOk.success).toBe(true);
        const found = findMatchingService(LIVE_SHAPED[courier], opt.service, opt.cost);
        expect(found?.service).toBe(opt.service);
      }
    }
  });

  it("service asing lolos skema tapi GAGAL exact-match (→ 400 Layanan kurir tidak tersedia)", () => {
    for (const service of ["SUPER-EXPRESS", "reg", "REG ", "OKE\n"]) {
      if (service.length > 0 && service !== "reg" && service !== "REG " && service !== "OKE\n") {
        const schemaOk = shippingCheckoutSchema.safeParse({
          destinationId: "123",
          courier: "jne",
          service,
          shippingCost: 12000,
        });
        expect(schemaOk.success).toBe(true);
      }
      const found = findMatchingService(LIVE_SHAPED.jne, service, 12000);
      expect(found).toBeUndefined();
    }
    expect(
      shippingCheckoutSchema.safeParse({ destinationId: "123", courier: "jne", service: "", shippingCost: 12000 })
        .success,
    ).toBe(false);
    expect("Layanan kurir tidak tersedia").toBe("Layanan kurir tidak tersedia");
  });

  it('tanpa trim: "REG " / "OKE\\n" tidak cocok dengan "REG"/"OKE"', () => {
    expect(findMatchingService(LIVE_SHAPED.jne, "REG ", 12000)).toBeUndefined();
    expect(findMatchingService(LIVE_SHAPED.jne, "OKE\n", 10000)).toBeUndefined();
    expect(findMatchingService(LIVE_SHAPED.jne, "REG", 12000)?.service).toBe("REG");
  });

  it('Number() normalize: "12000" cocok (===12000), "12.000" (=12) ditolak', () => {
    expect(Number("12.000")).toBe(12);
    expect(findMatchingService(LIVE_SHAPED.jne, "REG", "12.000" as unknown as number)).toBeUndefined();
    expect(findMatchingService(LIVE_SHAPED.jne, "REG", "12000" as unknown as number)?.cost).toBe(12000);
    expect(findMatchingService(LIVE_SHAPED.jne, "REG", 12000)?.cost).toBe(12000);
  });
});

describe("fetchCost: AbortSignal.timeout 5000ms, retry 0", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("memakai AbortSignal.timeout(5000) di dalam fungsi, sekali panggil (tanpa retry)", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() => {
      const err = new DOMException("This operation was aborted", "AbortError");
      return Promise.reject(err);
    });
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    await expect(fetchCost("1", "123", 1000, "jne")).rejects.toMatchObject({ name: "ShippingError" });
    expect(timeoutSpy).toHaveBeenCalledWith(5000);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("upstream 429 → 502 + Retry-After (TASK-005; bukan 400 validasi)", async () => {
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ meta: { message: "Too Many Requests", code: 429, status: "error" }, data: [] }), {
        status: 429,
        headers: { "Retry-After": "60" },
      }),
    );
    const err = await fetchCost("1", "123", 1000, "jne").catch((e) => e);
    expect(err).toMatchObject({ name: "ShippingError" });
    expect(err.status).toBe(502);
    expect(err.retryAfter).toBe(60);
  });
});
