import { describe, it, expect } from "vitest";
import {
  parseIdempotencyKey,
  normalizeFingerprint,
  extractClientIp,
  fallbackFingerprintHash,
  hashPayload,
  IDEMPOTENCY_TTL_MS,
  RECLAIM_AFTER_MS,
} from "@/lib/idempotency-service";
import {
  IdempotencyError,
  idempotencyStatusFor,
} from "@/lib/idempotency-errors";

describe("parseIdempotencyKey", () => {
  const valid = "550e8400-e29b-41d4-a716-446655440000";

  it("UUID v4 valid lolos apa adanya (di-trim)", () => {
    expect(parseIdempotencyKey(`  ${valid} `)).toBe(valid);
  });

  it.each([
    ["header hilang", null],
    ["header kosong", ""],
    ["bukan UUID", "abc"],
    ["UUID v1 (bukan v4)", "6ec0bd7f-11c0-11d1-8000-00805f15c9c1"],
    ["tanpa hyphen", "550e8400e29b41d4a716446655440000"],
  ])("%s → MISSING_KEY tanpa sentuh DB", (_label, header) => {
    try {
      parseIdempotencyKey(header);
      expect.unreachable("harus throw IdempotencyError");
    } catch (err) {
      expect(err).toBeInstanceOf(IdempotencyError);
      expect((err as IdempotencyError).code).toBe("MISSING_KEY");
      expect((err as Error).message).toBe("Idempotency-Key UUID v4 required");
    }
  });
});

describe("idempotencyStatusFor", () => {
  it("memetakan code → status HTTP sesuai kontrak", () => {
    expect(idempotencyStatusFor("MISSING_KEY")).toBe(400);
    expect(idempotencyStatusFor("OWNERSHIP")).toBe(409);
    expect(idempotencyStatusFor("IN_PROGRESS")).toBe(409);
    expect(idempotencyStatusFor("CONFLICT")).toBe(409);
    expect(idempotencyStatusFor("EXPIRED")).toBe(422);
  });
});

describe("hashPayload (TASK-005)", () => {
  it("stabil: urutan key tidak memengaruhi hash; beda isi → hash beda", () => {
    const a = { recipientName: "Budi", shippingCost: 12000 };
    const b = { shippingCost: 12000, recipientName: "Budi" };
    expect(hashPayload(a)).toBe(hashPayload(b));
    expect(hashPayload(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashPayload({ ...a, recipientName: "Orang Lain" })).not.toBe(
      hashPayload(a),
    );
  });
});

describe("normalizeFingerprint", () => {
  const UA =
    "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
  const AL = "id-ID,id;q=0.9,en-US;q=0.8";

  it("deterministik untuk input sama", () => {
    expect(normalizeFingerprint(UA, AL)).toBe(normalizeFingerprint(UA, AL));
  });

  it("hasil 64 hex char (sha256)", () => {
    expect(normalizeFingerprint(UA, AL)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("beda versi minor browser → sidik SAMA (versi angka di-strip)", () => {
    const newer = UA.replace("Chrome/126.0.0.0", "Chrome/127.0.0.1");
    expect(newer).not.toBe(UA);
    expect(normalizeFingerprint(newer, AL)).toBe(normalizeFingerprint(UA, AL));
  });

  it("browser beda keluarga → sidik BEDA", () => {
    const firefox =
      "Mozilla/5.0 (Linux; Android 10; Mobile; rv:126.0) Gecko/126.0 Firefox/126.0";
    expect(normalizeFingerprint(firefox, AL)).not.toBe(
      normalizeFingerprint(UA, AL),
    );
  });

  it("accept-language case-insensitive", () => {
    expect(normalizeFingerprint(UA, AL.toUpperCase())).toBe(
      normalizeFingerprint(UA, AL),
    );
  });
});

describe("extractClientIp", () => {
  it("x-real-ip menang atas x-forwarded-for", () => {
    const h = new Headers({
      "x-real-ip": "1.2.3.4",
      "x-forwarded-for": "9.9.9.9",
    });
    expect(extractClientIp(h)).toBe("1.2.3.4");
  });

  it("pakai elemen TERAKHIR x-forwarded-for (append-proxy, anti-spoof)", () => {
    const h = new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
    expect(extractClientIp(h)).toBe("5.6.7.8");
  });

  it("tanpa header IP → null (caller pakai fallback sidik)", () => {
    expect(extractClientIp(new Headers())).toBeNull();
  });

  it("IP tidak valid → null", () => {
    expect(extractClientIp(new Headers({ "x-real-ip": "abc" }))).toBeNull();
  });
});

describe("fallbackFingerprintHash", () => {
  const base = {
    userAgent: "Mozilla/5.0 Chrome/126.0.0.0",
    acceptLanguage: "id-ID",
    route: "/api/orders",
    salt: "salt-uji",
  };

  it("deterministik untuk input sama", () => {
    expect(fallbackFingerprintHash(base)).toBe(fallbackFingerprintHash(base));
  });

  it("beda route / beda salt → sidik BEDA", () => {
    expect(
      fallbackFingerprintHash({ ...base, route: "/api/orders/pos" }),
    ).not.toBe(fallbackFingerprintHash(base));
    expect(fallbackFingerprintHash({ ...base, salt: "garam-lain" })).not.toBe(
      fallbackFingerprintHash(base),
    );
  });

  it("UA beda versi minor → sidik SAMA", () => {
    expect(
      fallbackFingerprintHash({
        ...base,
        userAgent: "Mozilla/5.0 Chrome/127.0.0.1",
      }),
    ).toBe(fallbackFingerprintHash(base));
  });
});

describe("konstanta umur", () => {
  it("TTL 24 jam, reclaim 5 menit", () => {
    expect(IDEMPOTENCY_TTL_MS).toBe(24 * 60 * 60 * 1000);
    expect(RECLAIM_AFTER_MS).toBe(5 * 60 * 1000);
  });
});
