import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  SHIPPING_COURIERS,
  SHIPPING_SERVICES,
  SHIPPING_SERVICE_ENUM,
  courierSchema,
  serviceSchema,
  selectShippingOption,
  normalizeCityType,
  buildDestinationLabel,
  komerceCostEnvelopeSchema,
  kgToGrams,
  type KomerceCostOption,
} from "@/lib/validations/shipping";
import { shippingCostSchema } from "@/lib/validation";
import {
  calculateShippingCost,
  fetchCost,
  ShippingError,
} from "@/lib/shipping-service";

const OPTS: KomerceCostOption[] = [
  { name: "JNE", code: "jne", service: "REG", description: "Reguler", cost: 12000, etd: "2-3" },
  { name: "JNE", code: "jne", service: "YES", description: "Yakin Esok Sampai", cost: 25000, etd: "1" },
];

function komerceEnvelope(data: unknown, code = 200) {
  return { meta: { code, status: code === 200 ? "success" : "error" }, data };
}

describe("SHIPPING_COURIERS single-source strict-lowercase", () => {
  it("berisi tepat jne/tiki/pos", () => {
    expect([...SHIPPING_COURIERS]).toEqual(["jne", "tiki", "pos"]);
  });

  it('"JNE" / " Jne " ditolak (tanpa normalisasi diam-diam)', () => {
    for (const bad of ["JNE", "Jne", " jne", "jne ", "JNE ", "jnt", "", "unknown"]) {
      expect(courierSchema.safeParse(bad).success).toBe(false);
      expect(
        shippingCostSchema.safeParse({ destinationId: "123", weightGrams: 1000, courier: bad }).success,
      ).toBe(false);
    }
    expect(courierSchema.safeParse("jne").success).toBe(true);
  });
});

describe("SHIPPING_SERVICE_ENUM single-source + trim min(1) max(16)", () => {
  it("nilai uppercase persis RajaOngkir", () => {
    expect([...SHIPPING_SERVICES]).toEqual(expect.arrayContaining(["REG", "OKE", "YES"]));
    for (const s of SHIPPING_SERVICES) {
      expect(SHIPPING_SERVICE_ENUM.safeParse(s).success).toBe(true);
    }
    expect(SHIPPING_SERVICE_ENUM.safeParse("reg").success).toBe(false);
  });

  it("service request: kosong/d Terlalu panjang ditolak, asing lolos skema", () => {
    expect(serviceSchema.safeParse("").success).toBe(false);
    expect(serviceSchema.safeParse("   ").success).toBe(false);
    expect(serviceSchema.safeParse("A".repeat(17)).success).toBe(false);
    expect(serviceSchema.safeParse("REG").success).toBe(true);
    expect(serviceSchema.safeParse("SUPER-EXPRESS").success).toBe(true);
    expect(selectShippingOption(OPTS, "SUPER-EXPRESS", 99999)).toBeUndefined();
  });
});

describe("seleksi costs case-sensitive", () => {
  it("match persis atau 400 (undefined): tanpa lower/trim longgar", () => {
    expect(selectShippingOption(OPTS, "REG", 12000)?.cost).toBe(12000);
    expect(selectShippingOption(OPTS, "reg", 12000)).toBeUndefined();
    expect(selectShippingOption(OPTS, "REG ", 12000)).toBeUndefined();
    expect(selectShippingOption(OPTS, "REG", 99999)).toBeUndefined();
    expect(selectShippingOption(OPTS, "REG", "12.000")).toBeUndefined();
  });

  it("tanpa service pakai opsi pertama + serviceName-nya", () => {
    const picked = selectShippingOption(OPTS);
    expect(picked?.service).toBe("REG");
    expect(picked?.cost).toBe(12000);
  });

  it("larang shipping=0 dan opsi kosong", () => {
    expect(selectShippingOption([])).toBeUndefined();
    const zeroed: KomerceCostOption[] = [{ ...OPTS[0], cost: 0 }];
    expect(selectShippingOption(zeroed)).toBeUndefined();
    expect(selectShippingOption(zeroed, "REG", 0)).toBeUndefined();
  });
});

describe("kontrak Zod v4 file ongkir (tanpa pola v3)", () => {
  it("scan errorMap nol di kedua file", async () => {
    const fs = await import("node:fs/promises");
    for (const f of ["src/lib/validations/shipping.ts", "src/lib/shipping-service.ts"]) {
      const src = await fs.readFile(f, "utf8");
      expect(src).not.toContain("errorMap");
      expect(src).not.toContain("required_error");
      expect(src).not.toContain("invalid_type_error");
      expect(src).not.toContain("message:");
    }
  });

  it("tidak ada fetch/AbortSignal.timeout top-level module (import tidak memanggil jaringan)", async () => {
    const fetchMock = vi.fn(() => {
      throw new Error("fetch top-level terpanggil saat import");
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();
    await import("@/lib/shipping-service");
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("response Komerce menerima metadata tambahan tanpa meneruskannya", () => {
  const secretSentinel = "provider-secret-sentinel";
  const payload = {
    request_id: secretSentinel,
    meta: {
      message: "Success Calculate Domestic Shipping cost",
      code: 200,
      status: "success",
      internal_trace: secretSentinel,
    },
    data: [
      {
        ...OPTS[0],
        provider_token: secretSentinel,
      },
    ],
  };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("strip unknown key di envelope, meta, dan opsi", () => {
    const parsed = komerceCostEnvelopeSchema.parse(payload);

    expect(parsed).toEqual({
      meta: { code: 200, status: "success" },
      data: [OPTS[0]],
    });
    expect(JSON.stringify(parsed)).not.toContain(secretSentinel);
  });

  it.each([
    ["calculateShippingCost", calculateShippingCost],
    ["fetchCost", fetchCost],
  ])("%s menerima respons sukses realistis dan tidak membocorkan metadata", async (_name, loadCost) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(payload), { status: 200 }),
    );
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");

    const out = await loadCost("1", "123", 1000, "jne");

    expect(out).toEqual([OPTS[0]]);
    expect(JSON.stringify(out)).not.toContain(secretSentinel);
  });

  it.each([
    ["meta.code hilang", { meta: { status: "success" }, data: [OPTS[0]] }],
    ["meta.status salah tipe", { meta: { code: 200, status: true }, data: [OPTS[0]] }],
    ["option.service hilang", komerceEnvelope([{ ...OPTS[0], service: undefined }])],
    ["option.cost salah tipe", komerceEnvelope([{ ...OPTS[0], cost: "bukan-angka" }])],
  ])("tetap menolak field wajib yang invalid: %s", (_name, invalidPayload) => {
    expect(komerceCostEnvelopeSchema.safeParse(invalidPayload).success).toBe(false);
  });
});

describe("calculateShippingCost: form-urlencoded + 3 kategori gagal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("kirim POST form-urlencoded + header key (mock assert merah kalau JSON)", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input: string | URL | Request, init?: RequestInit) => {
      seen = { url: String(input), init: init ?? {} };
      return new Response(JSON.stringify(komerceEnvelope(OPTS)), { status: 200 });
    });
    const out = await calculateShippingCost("1", "123", 1000, "jne");
    expect(out).toHaveLength(2);
    expect(seen!.url).toContain("/calculate/domestic-cost");
    expect(seen!.init.method).toBe("POST");
    const headers = seen!.init.headers as Record<string, string>;
    expect(headers["key"]).toBe("k-test");
    expect(headers["Content-Type"]).toBe("application/x-www-form-urlencoded");
    const body = seen!.init.body as URLSearchParams;
    expect(body).toBeInstanceOf(URLSearchParams);
    expect(body.get("origin")).toBe("1");
    expect(body.get("destination")).toBe("123");
    expect(body.get("weight")).toBe("1000");
    expect(body.get("courier")).toBe("jne");
    expect(() => JSON.parse(String(body))).toThrow();
  });

  it("results kosong / data hilang / costs kosong → 400 bukan 500", async () => {
    const cases: unknown[] = [
      komerceEnvelope([]),
      { meta: { code: 200, status: "success" } },
      { meta: { code: 200, status: "success" }, data: [{ name: "JNE" }] },
      { results: [] },
      { rajaongkir: { status: { code: 200 }, results: [] } },
    ];
    for (const payload of cases) {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify(payload), { status: 200 }),
      );
      const err = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
      expect(err).toBeInstanceOf(ShippingError);
      expect(err.status).toBe(400);
    }
  });

  it("status.code != 200 (payload) → 400", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(komerceEnvelope([], 400)), { status: 200 }),
    );
    const err = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(err).toBeInstanceOf(ShippingError);
    expect(err.status).toBe(400);
  });

  it("HTTP 4xx lain → 400; 429/5xx/timeout → 502 tanpa fallback (TASK-005)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(komerceEnvelope([], 400)), { status: 400 }),
    );
    const e4 = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(e4.status).toBe(400);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(komerceEnvelope([], 429)), {
        status: 429,
        headers: { "Retry-After": "120" },
      }),
    );
    const e429 = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(e429.status).toBe(502);
    expect(e429.retryAfter).toBe(120);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("boom", { status: 500 }));
    const e5 = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(e5.status).toBe(502);

    vi.spyOn(globalThis, "fetch").mockRejectedValue(new DOMException("timeout", "TimeoutError"));
    const et = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(et.status).toBe(502);
  });

  it.each([0, -1, 12.5, "bukan-angka"])(
    "200 dengan semua cost invalid (%s) → 400 tanpa fallback",
    async (cost) => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(
          JSON.stringify(komerceEnvelope([{ ...OPTS[0], cost }])),
          { status: 200 },
        ),
      );
      const err = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
      expect(err).toBeInstanceOf(ShippingError);
      expect(err.status).toBe(400);
    },
  );

  it("retry 0: fetch dipanggil tepat sekali + AbortSignal.timeout(5000) di dalam fungsi", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(komerceEnvelope(OPTS)), { status: 200 }),
    );
    await calculateShippingCost("1", "123", 1000, "jne");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(timeoutSpy).toHaveBeenCalledWith(5000);
  });
});

describe("label city_type ternormalisasi + konversi kg→gram", () => {
  it("normalizeCityType Title-Case (bukan mentah)", () => {
    expect(normalizeCityType("KABUPATEN")).toBe("Kabupaten");
    expect(normalizeCityType("Kab.")).toBe("Kabupaten");
    expect(normalizeCityType("KOTA")).toBe("Kota");
    expect(normalizeCityType("kota")).toBe("Kota");
  });

  it("buildDestinationLabel memuat city_type ternormalisasi", () => {
    expect(
      buildDestinationLabel({ province: "Jawa Barat", cityName: "Bandung", cityTypeRaw: "KABUPATEN", districtName: "Cicendo" }),
    ).toBe("Jawa Barat, Bandung (Kabupaten), Cicendo");
    expect(
      buildDestinationLabel({ province: "DKI Jakarta", cityName: "Jakarta Selatan", cityTypeRaw: "KOTA" }),
    ).toBe("DKI Jakarta, Jakarta Selatan (Kota)");
  });

  it("kgToGrams ×1000 round_half_up integer", () => {
    expect(kgToGrams(1)).toBe(1000);
    expect(kgToGrams(1.5)).toBe(1500);
    expect(kgToGrams(0.1)).toBe(100);
  });
});
