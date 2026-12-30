import { describe, it, expect } from "vitest";
import {
  createOrderSchema,
  createReviewSchema,
  performanceVoteSchema,
  addToCartSchema,
  registerSchema,
  resetPasswordSchema,
  parfumCreateSchema,
  parfumUpdateSchema,
  stockAdjustSchema,
} from "@/lib/validation";


describe("createOrderSchema", () => {
  it("menerima payload checkout yang valid", () => {
    const result = createOrderSchema.safeParse({
      recipientName: "Budi",
      recipientPhone: "081234567890",
      fullAddress: "Jl. Merdeka No. 1 RT 01 RW 02",
      provinceName: "Jawa Barat",
      cityName: "Bandung",
      districtName: "Cicendo",
      postalCode: "40171",
    });
    expect(result.success).toBe(true);
  });

  it("menolak kode pos bukan 5 digit angka", () => {
    const result = createOrderSchema.safeParse({
      recipientName: "Budi",
      recipientPhone: "081234567890",
      fullAddress: "Jl. Merdeka No. 1 RT 01 RW 02",
      provinceName: "Jawa Barat",
      cityName: "Bandung",
      districtName: "Cicendo",
      postalCode: "abcde",
    });
    expect(result.success).toBe(false);
  });

  it("menolak nama penerima terlalu pendek", () => {
    const result = createOrderSchema.safeParse({
      recipientName: "B",
      recipientPhone: "081234567890",
      fullAddress: "Jl. Merdeka No. 1 RT 01 RW 02",
      provinceName: "Jawa Barat",
      cityName: "Bandung",
      districtName: "Cicendo",
      postalCode: "40171",
    });
    expect(result.success).toBe(false);
  });

  it("menerima payload POS tanpa alamat (kasir, customer hadir)", () => {
    const result = createOrderSchema.safeParse({
      channel: "POS",
      recipientName: "POS Customer",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.channel).toBe("POS");
    }
  });

  it("menolak payload ONLINE tanpa alamat (channel default ONLINE)", () => {
    const result = createOrderSchema.safeParse({ recipientName: "Budi" });
    expect(result.success).toBe(false);
  });

  it("menolak channel tak dikenal", () => {
    const result = createOrderSchema.safeParse({ channel: "XYZ", recipientName: "Budi" });
    expect(result.success).toBe(false);
  });
});

describe("createReviewSchema", () => {
  it("menolak rating diluar 1-5", () => {
    expect(createReviewSchema.safeParse({ parfumId: "x", rating: 0, text: "Pendapat saya cukup panjang" }).success).toBe(false);
    expect(createReviewSchema.safeParse({ parfumId: "x", rating: 6, text: "Pendapat saya cukup panjang" }).success).toBe(false);
  });
  it("menolak review di bawah 10 karakter", () => {
    expect(createReviewSchema.safeParse({ parfumId: "x", rating: 4, text: "mantap" }).success).toBe(false);
  });
});

describe("performanceVoteSchema", () => {
  it("menerima vote 1-5 dan menolak 0/6", () => {
    const ok = { parfumId: "x", longevity: 4, sillage: 3, projection: 5 };
    expect(performanceVoteSchema.safeParse(ok).success).toBe(true);
    expect(performanceVoteSchema.safeParse({ ...ok, longevity: 0 }).success).toBe(false);
    expect(performanceVoteSchema.safeParse({ ...ok, sillage: 6 }).success).toBe(false);
  });
});

describe("addToCartSchema", () => {
  it("menerima quantity 1-20, menolak 0 dan 21", () => {
    expect(addToCartSchema.safeParse({ parfumId: "x", quantity: 1 }).success).toBe(true);
    expect(addToCartSchema.safeParse({ parfumId: "x", quantity: 20 }).success).toBe(true);
    expect(addToCartSchema.safeParse({ parfumId: "x", quantity: 0 }).success).toBe(false);
    expect(addToCartSchema.safeParse({ parfumId: "x", quantity: 21 }).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("menolak password < 8 karakter (sejalan dengan batas server)", () => {
    expect(registerSchema.safeParse({ email: "a@b.dev", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "a@b.dev", password: "enoughlong" }).success).toBe(true);
  });
});

describe("resetPasswordSchema", () => {
  it("menggunakan aturan password registrasi sebagai sumber tunggal", () => {
    expect(resetPasswordSchema.shape.password).toBe(registerSchema.shape.password);
  });

  it.each([
    [7, false],
    [8, true],
    [72, true],
    [73, false],
  ])("memvalidasi batas password %i karakter", (length, accepted) => {
    const password = ` ${"a".repeat(Math.max(length - 2, 0))} `;
    expect(resetPasswordSchema.safeParse({ token: "tok", password }).success).toBe(accepted);
  });
});

describe("parfumCreateSchema", () => {
  const base = {
    name: "Parfum Test",
    slug: "parfum-test",
    brandId: "b1",
    gender: "UNISEX",
    concentration: "Eau de Parfum (EDP): 10–20%",
    sillage: "Sedang",
    projection: "Sedang",
    longevityLabel: "Sedang (8-12 jam)",
    description: "Deskripsi parfum yang cukup panjang untuk valid.",
    stock: 5,
  };
  it("menerima parfum valid dan menolak slug tidak aman", () => {
    expect(parfumCreateSchema.safeParse(base).success).toBe(true);
    expect(parfumCreateSchema.safeParse({ ...base, slug: "../etc/passwd" }).success).toBe(false);
    expect(parfumCreateSchema.safeParse({ ...base, slug: "Slug Kapital" }).success).toBe(false);
  });

  it("parfumUpdateSchema tidak lagi menerima key stock (ledger Fase 1)", () => {
    expect(parfumUpdateSchema.safeParse({ price: 150000 }).success).toBe(true);
    expect("stock" in parfumUpdateSchema.shape).toBe(false);
  });
});

describe("stockAdjustSchema", () => {
  it("menerima mode delta valid", () => {
    expect(
      stockAdjustSchema.safeParse({ mode: "delta", delta: 5, reason: "Koreksi hasil opname gudang" }).success
    ).toBe(true);
  });
  it("menolak delta 0 dan delta hilang pada mode delta", () => {
    expect(
      stockAdjustSchema.safeParse({ mode: "delta", delta: 0, reason: "Koreksi hasil opname gudang" }).success
    ).toBe(false);
    expect(
      stockAdjustSchema.safeParse({ mode: "delta", reason: "Koreksi hasil opname gudang" }).success
    ).toBe(false);
  });
  it("menolak targetStock pada mode delta dan delta pada mode target", () => {
    expect(
      stockAdjustSchema.safeParse({ mode: "delta", delta: 3, targetStock: 10, reason: "Koreksi hasil opname gudang" }).success
    ).toBe(false);
    expect(
      stockAdjustSchema.safeParse({ mode: "target", targetStock: 10, delta: 3, reason: "Penyesuaian ke hasil opname" }).success
    ).toBe(false);
  });
  it("menerima mode target valid, menolak targetStock hilang/negatif", () => {
    expect(
      stockAdjustSchema.safeParse({ mode: "target", targetStock: 7, reason: "Penyesuaian ke hasil opname" }).success
    ).toBe(true);
    expect(
      stockAdjustSchema.safeParse({ mode: "target", reason: "Penyesuaian ke hasil opname" }).success
    ).toBe(false);
    expect(
      stockAdjustSchema.safeParse({ mode: "target", targetStock: -1, reason: "Penyesuaian ke hasil opname" }).success
    ).toBe(false);
  });
  it("menolak reason pendek (< 10 karakter)", () => {
    expect(
      stockAdjustSchema.safeParse({ mode: "delta", delta: 2, reason: "pendek" }).success
    ).toBe(false);
  });
});
