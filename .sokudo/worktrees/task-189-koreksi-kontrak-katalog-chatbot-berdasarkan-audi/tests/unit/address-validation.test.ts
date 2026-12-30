import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  addressCreateSchema,
  addressSetDefaultSchema,
  addressUpdateSchema,
} from "@/lib/validation";

const validAddress = {
  label: "Rumah",
  recipientName: "Budi Santoso",
  recipientPhone: "081234567890",
  detailAddress: "Jalan Merdeka Nomor 12",
  provinceName: "Jawa Barat",
  cityName: "Bandung",
  districtName: "Cicendo",
  postalCode: "40171",
};

const location = {
  provinceName: validAddress.provinceName,
  cityName: validAddress.cityName,
  districtName: validAddress.districtName,
  postalCode: validAddress.postalCode,
  destinationId: null,
};

const serverOwnedKeys = [
  "id",
  "userId",
  "isDefault",
  "provinceCity",
  "createdAt",
  "updatedAt",
] as const;

describe("addressCreateSchema", () => {
  it("menerima alamat lengkap dan mengisi destinationId null bila absen", () => {
    expect(addressCreateSchema.parse(validAddress)).toEqual({
      ...validAddress,
      destinationId: null,
    });
    expect(addressCreateSchema.parse({ ...validAddress, destinationId: null }).destinationId).toBeNull();
  });

  it("trim semua string sebelum mengecek batas dan mengembalikan nilai bersih", () => {
    expect(addressCreateSchema.parse({
      label: "  R  ",
      recipientName: "  Bu  ",
      recipientPhone: "  +62812345678  ",
      detailAddress: "  1234567890  ",
      provinceName: "  Ja  ",
      cityName: "  Ba  ",
      districtName: "  Ci  ",
      postalCode: "  40171  ",
      destinationId: "  123  ",
    })).toEqual({
      label: "R",
      recipientName: "Bu",
      recipientPhone: "+62812345678",
      detailAddress: "1234567890",
      provinceName: "Ja",
      cityName: "Ba",
      districtName: "Ci",
      postalCode: "40171",
      destinationId: "123",
    });
  });

  it.each([
    ["label", 1, 50],
    ["recipientName", 2, 100],
    ["detailAddress", 10, 500],
    ["provinceName", 2, 100],
    ["cityName", 2, 100],
    ["districtName", 2, 100],
  ] as const)("menegakkan batas %s %i–%i setelah trim", (field, min, max) => {
    for (const length of [min, max]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, [field]: `  ${"a".repeat(length)}  ` }).success).toBe(true);
    }
    for (const length of [min - 1, max + 1]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, [field]: `  ${"a".repeat(length)}  ` }).success).toBe(false);
    }
  });

  it("mewajibkan semua field create", () => {
    for (const field of Object.keys(validAddress)) {
      const input: Record<string, unknown> = { ...validAddress };
      delete input[field];
      expect(addressCreateSchema.safeParse(input).success).toBe(false);
    }
  });

  it("menyamakan penerimaan nomor yang sudah ditrim dengan pola HTML checkout", () => {
    const checkout = readFileSync(new URL("../../src/app/(storefront)/checkout/page.tsx", import.meta.url), "utf8");
    const sourcePattern = checkout.match(/id="recipient-phone"[\s\S]*?pattern="([^"]+)"/)?.[1];
    expect(sourcePattern).toBeDefined();
    const htmlPattern = new RegExp(sourcePattern ?? "(?!)");

    for (const phone of [
      "081234567", "0812345678901", "6281234567", "62812345678901",
      "+62812345678", "+628123456789012", "  081234567890  ",
      "08123456", "08123456789012", "628123456", "+6281234567",
      "089234567", "0812345a89", "08 12345678", "02123456789",
      "08123456789x", "+6208123456789", "", "   ",
    ]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, recipientPhone: phone }).success)
        .toBe(htmlPattern.test(phone.trim()));
    }
  });

  it("menerima tiga prefix HP dan menolak format yang salah", () => {
    for (const recipientPhone of ["081234567", "6281234567", "+62812345678"]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, recipientPhone }).success).toBe(true);
    }
    for (const recipientPhone of ["08123456", "08123456789012", "02123456789", "08123a5678", "08 1234567"]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, recipientPhone }).success).toBe(false);
    }
  });

  it("menolak kode pos selain tepat lima digit ASCII", () => {
    for (const postalCode of ["1234", "123456", "12a45", "１２３４５", "12 45", ""]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, postalCode }).success).toBe(false);
    }
    expect(addressCreateSchema.parse({ ...validAddress, postalCode: "  12345  " }).postalCode).toBe("12345");
  });

  it("menerima destinationId satu sampai 20 digit, termasuk trim", () => {
    for (const destinationId of ["1", "9".repeat(20), "  123  "]) {
      const parsed = addressCreateSchema.parse({ ...validAddress, destinationId });
      expect(parsed.destinationId).toBe(destinationId.trim());
    }
    for (const destinationId of ["", "   ", "9".repeat(21), "12a", "１２", 123]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, destinationId }).success).toBe(false);
    }
  });

  it("menolak null dan tipe selain string pada field wajib", () => {
    for (const field of Object.keys(validAddress)) {
      for (const value of [null, 123, false, [], {}]) {
        expect(addressCreateSchema.safeParse({ ...validAddress, [field]: value }).success).toBe(false);
      }
    }
  });

  it("menolak field milik server dan key asing", () => {
    for (const key of [...serverOwnedKeys, "unknown"]) {
      expect(addressCreateSchema.safeParse({ ...validAddress, [key]: "forged" }).success).toBe(false);
    }
  });

  it("menolak body yang bukan object biasa", () => {
    for (const body of [null, [], [validAddress], "alamat", 1, true]) {
      expect(addressCreateSchema.safeParse(body).success).toBe(false);
    }
  });
});

describe("addressUpdateSchema", () => {
  it.each([
    ["label", "Kantor"],
    ["recipientName", "Ani"],
    ["recipientPhone", "+62812345678"],
    ["detailAddress", "Jalan Cendana Nomor 21"],
  ] as const)("menerima PATCH %s saja tanpa menyisipkan destinationId", (field, value) => {
    const parsed = addressUpdateSchema.parse({ [field]: `  ${value}  ` });
    expect(parsed).toEqual({ [field]: value });
    expect(Object.hasOwn(parsed, "destinationId")).toBe(false);
  });

  it("menolak PATCH kosong", () => {
    expect(addressUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("menolak key PATCH yang hadir tanpa nilai", () => {
    expect(addressUpdateSchema.safeParse({ label: undefined }).success).toBe(false);
    expect(addressUpdateSchema.safeParse({ ...location, destinationId: undefined }).success).toBe(false);
  });

  it("mewajibkan kelima field lokasi jika salah satunya hadir", () => {
    for (const field of Object.keys(location)) {
      expect(addressUpdateSchema.safeParse({ [field]: location[field as keyof typeof location] }).success).toBe(false);
      const partial: Record<string, unknown> = { ...location };
      delete partial[field];
      expect(addressUpdateSchema.safeParse(partial).success).toBe(false);
    }
  });

  it("menerima lokasi lengkap dengan destinationId null atau digit", () => {
    expect(addressUpdateSchema.parse(location)).toEqual(location);
    expect(addressUpdateSchema.parse({
      ...location,
      provinceName: "  Jawa Barat  ",
      destinationId: "  123  ",
    })).toEqual({ ...location, destinationId: "123" });
  });

  it("menolak null selain destinationId dan nilai invalid di lokasi lengkap", () => {
    for (const field of Object.keys(validAddress)) {
      const input = field in location ? { ...location, [field]: null } : { [field]: null };
      expect(addressUpdateSchema.safeParse(input).success).toBe(false);
    }
    for (const destinationId of ["", "9".repeat(21), 12]) {
      expect(addressUpdateSchema.safeParse({ ...location, destinationId }).success).toBe(false);
    }
  });

  it("menolak field milik server, key asing, dan root non-object", () => {
    for (const key of [...serverOwnedKeys, "unknown"]) {
      expect(addressUpdateSchema.safeParse({ label: "Rumah", [key]: "forged" }).success).toBe(false);
    }
    for (const body of [null, [], "alamat", 1, true]) {
      expect(addressUpdateSchema.safeParse(body).success).toBe(false);
    }
  });
});

describe("addressSetDefaultSchema", () => {
  it("hanya menerima object kosong", () => {
    expect(addressSetDefaultSchema.parse({})).toEqual({});
    for (const key of [...serverOwnedKeys, "unknown", "label"]) {
      expect(addressSetDefaultSchema.safeParse({ [key]: "forged" }).success).toBe(false);
    }
    for (const body of [null, [], "", 1, true]) {
      expect(addressSetDefaultSchema.safeParse(body).success).toBe(false);
    }
  });
});
