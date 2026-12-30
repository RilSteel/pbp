import { describe, it, expect, vi, afterEach } from "vitest";
import { calculatePosTotals, PosError } from "@/lib/pos-service";

describe("calculatePosTotals — formula terkunci", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("satu baris: 100000 × 2 → subtotal 200000, total 200000", () => {
    const out = calculatePosTotals({
      lines: [{ priceSnapshot: 100000, quantity: 2 }],
    });
    expect(out.lineTotals).toEqual([200000]);
    expect(out.subtotal).toBe(200000);
    expect(out.total).toBe(200000);
  });

  it("per-baris dulu baru final: 2 baris 2.345 → [2.35, 2.35], subtotal 4.70", () => {
    const out = calculatePosTotals({
      lines: [
        { priceSnapshot: 2.345, quantity: 1 },
        { priceSnapshot: 2.345, quantity: 1 },
      ],
    });
    expect(out.lineTotals).toEqual([2.35, 2.35]);
    expect(out.subtotal).toBe(4.7);
    expect(out.total).toBe(4.7);
  });

  it("subtotal TANPA round ulang: 0.005 + 0.005 → 0.02 (bukan 0.01)", () => {
    const out = calculatePosTotals({
      lines: [
        { priceSnapshot: 0.005, quantity: 1 },
        { priceSnapshot: 0.005, quantity: 1 },
      ],
    });
    expect(out.lineTotals).toEqual([0.01, 0.01]);
    expect(out.subtotal).toBe(0.02);
  });

  it("bebas galat Float biner: 0.1 + 0.2 → subtotal TEPAT 0.3", () => {
    const out = calculatePosTotals({
      lines: [
        { priceSnapshot: 0.1, quantity: 1 },
        { priceSnapshot: 0.2, quantity: 1 },
      ],
    });
    expect(out.subtotal).toBe(0.3);
    expect(out.total).toBe(0.3);
  });

  it("perkalian qty dikali dulu baru round: 19.99 × 3 → 59.97 (bukan 59.9699…)", () => {
    const out = calculatePosTotals({
      lines: [{ priceSnapshot: 19.99, quantity: 3 }],
    });
    expect(out.lineTotals).toEqual([59.97]);
    expect(out.subtotal).toBe(59.97);
  });

  it("total akhir: subtotal 100 − discount 10 + tax 5 + shipping 2000 → 2095", () => {
    const out = calculatePosTotals({
      lines: [{ priceSnapshot: 100, quantity: 1 }],
      discount: 10,
      tax: 5,
      shippingServer: 2000,
    });
    expect(out.subtotal).toBe(100);
    expect(out.total).toBe(2095);
  });

  it("discount == subtotal → total 0 (BOLEH, bukan clamp — clamp yang dilarang)", () => {
    const out = calculatePosTotals({
      lines: [{ priceSnapshot: 50000, quantity: 1 }],
      discount: 50000,
    });
    expect(out.total).toBe(0);
  });

  it("discount > subtotal → 400 (hasil negatif dilarang, JANGAN clamp ke 0)", () => {
    expect(() =>
      calculatePosTotals({
        lines: [{ priceSnapshot: 50000, quantity: 1 }],
        discount: 100000,
      }),
    ).toThrowError(PosError);
    try {
      calculatePosTotals({
        lines: [{ priceSnapshot: 50000, quantity: 1 }],
        discount: 100000,
      });
      expect.unreachable();
    } catch (err) {
      expect(err).toMatchObject({ name: "PosError", status: 400 });
    }
  });

  it.each([
    ["discount negatif", { discount: -1 }],
    ["tax negatif", { tax: -1 }],
    ["shipping negatif", { shippingServer: -500 }],
    ["qty nol", { lines: [{ priceSnapshot: 100, quantity: 0 }] }],
    ["qty negatif", { lines: [{ priceSnapshot: 100, quantity: -2 }] }],
    ["harga negatif", { lines: [{ priceSnapshot: -100, quantity: 1 }] }],
  ])("guard negatif: %s → 400", (_label, extra) => {
    const base = { lines: [{ priceSnapshot: 100, quantity: 1 }] };
    expect(() => calculatePosTotals({ ...base, ...extra })).toThrowError(
      expect.objectContaining({ name: "PosError", status: 400 }),
    );
  });

  it("diskon PERSEN dilarang: field discountPercent ditolak strict 400", () => {
    expect(() =>
      calculatePosTotals({
        lines: [{ priceSnapshot: 100000, quantity: 1 }],
        discountPercent: 10,
      }),
    ).toThrowError(expect.objectContaining({ name: "PosError", status: 400 }));
  });

  it("discount/tax/shipping >2 desimal ditolak 400 (IDR presisi sen)", () => {
    expect(() =>
      calculatePosTotals({
        lines: [{ priceSnapshot: 100, quantity: 1 }],
        discount: 10.005,
      }),
    ).toThrowError(expect.objectContaining({ name: "PosError", status: 400 }));
  });

  it("batas Decimal(12,2): total TEPAT 9999999999.99 lolos", () => {
    const out = calculatePosTotals({
      lines: [{ priceSnapshot: 9999999999.99, quantity: 1 }],
    });
    expect(out.total).toBe(9999999999.99);
  });

  it("batas Decimal(12,2): subtotal 2× max → 400 overflow", () => {
    expect(() =>
      calculatePosTotals({
        lines: [{ priceSnapshot: 9999999999.99, quantity: 2 }],
      }),
    ).toThrowError(expect.objectContaining({ name: "PosError", status: 400 }));
  });

  it("total client DIABAIKAN: kirim 1 perak pun total server tetap dipakai", () => {
    const out = calculatePosTotals({
      lines: [{ priceSnapshot: 100000, quantity: 1 }],
      clientTotal: 1,
    });
    expect(out.total).toBe(100000);
  });

  it("selisih client vs server di-log warn beserta nominal selisih", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    calculatePosTotals({
      lines: [{ priceSnapshot: 100000, quantity: 1 }],
      clientTotal: 99999,
    });
    expect(warnSpy).toHaveBeenCalledOnce();
    const firstArg = String(warnSpy.mock.calls[0]?.[0] ?? "");
    expect(firstArg).toContain("100000");
    expect(firstArg).toContain("-1");
  });

  it("client cocok dengan server → TIDAK ada warn mismatch", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    calculatePosTotals({
      lines: [{ priceSnapshot: 100000, quantity: 1 }],
      clientTotal: 100000,
    });
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("kontrak anti-Float", () => {
  it("implementasi bebas parseFloat/aritmetika Float di jalur uang + PosError punya status 400", async () => {
    const src = await import("node:fs/promises").then((fs) =>
      fs.readFile("src/lib/pos-service.ts", "utf8"),
    );
    expect(src).not.toContain("parseFloat(");
    expect(src).toContain("BigInt");
    expect(PosError.prototype).toBeInstanceOf(Error);
    expect(new PosError("x").status).toBe(400);
  });
});
