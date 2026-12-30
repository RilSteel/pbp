import { describe, it, expect, vi, afterEach } from "vitest";


afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("generateId (src/lib/uuid)", () => {
  it("merah-dulu: mengembalikan UUID v4 saat randomUUID tersedia", async () => {
    const { generateId } = await import("@/lib/uuid");
    expect(generateId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it("tidak throw saat crypto.randomUUID tidak ada (fallback randomBytes hex)", async () => {
    const { generateId } = await import("@/lib/uuid");
    const cryptoObj = globalThis.crypto as unknown as Record<string, unknown>;
    const asli = cryptoObj.randomUUID;
    cryptoObj.randomUUID = undefined;
    try {
      const id = generateId();
      expect(id).toMatch(/^[0-9a-f]{32}$/);
    } finally {
      cryptoObj.randomUUID = asli;
    }
  });
});

describe("midtrans-service tanpa efek samping top-level", () => {
  it("import tidak memicu fetch dan tidak menulis log", async () => {
    vi.resetModules();
    delete process.env.MIDTRANS_SERVER_KEY;
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("fetch tidak boleh jalan saat import"));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await import("@/lib/midtrans-service");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("getBaseUrl/isSandbox lazy: ikut env TERKINI, bukan cache saat import", async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_MIDTRANS_IS_SANDBOX = "true";
    const mod = await import("@/lib/midtrans-service");
    expect(mod.getBaseUrl()).toBe("https://api.sandbox.midtrans.com");
    expect(mod.isSandbox()).toBe(true);

    process.env.NEXT_PUBLIC_MIDTRANS_IS_SANDBOX = "false";
    expect(mod.getBaseUrl()).toBe("https://api.midtrans.com");
    expect(mod.isSandbox()).toBe(false);

    delete process.env.NEXT_PUBLIC_MIDTRANS_IS_SANDBOX;
  });
});

describe("shipping-service tanpa efek samping top-level", () => {
  it("import tidak memicu fetch; getBaseUrl lazy dan bisa di-override via env", async () => {
    vi.resetModules();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("fetch tidak boleh jalan saat import"));
    const mod = await import("@/lib/shipping-service");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mod.getBaseUrl()).toBe("https://rajaongkir.komerce.id/api/v1");

    process.env.RAJAONGKIR_BASE_URL = "https://proxy.lokal/rajaongkir";
    try {
      expect(mod.getBaseUrl()).toBe("https://proxy.lokal/rajaongkir");
    } finally {
      delete process.env.RAJAONGKIR_BASE_URL;
    }
  });
});
