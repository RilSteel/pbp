import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";


const mockProcessNotif = vi.hoisted(() => vi.fn());

vi.mock("@/lib/order-service", async (importOriginal) => {
  const mod =
    await importOriginal<typeof import("@/lib/order-service")>();
  return {
    ...mod,
    processMidtransNotification: mockProcessNotif,
  };
});

import { verifyGrossAmount } from "@/lib/order-service";
import { processMidtransNotification } from "@/lib/order-service";
import { POST } from "@/app/api/webhook/midtrans/route";

const TEST_KEY = "unit-test-midtrans-server-key";
const STATUS_CODE = "200";
const TX_ID = "tx-gross-1";

function sig(orderId: string, statusCode: string, gross: string): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${gross}${TEST_KEY}`)
    .digest("hex");
}

function rawBody(
  orderId: string,
  statusCode: string,
  gross: string,
  signature: string,
  status = "settlement"
): string {
  return (
    `{"order_id":"${orderId}","status_code":"${statusCode}",` +
    `"gross_amount":"${gross}","signature_key":"${signature}",` +
    `"transaction_id":"${TX_ID}","transaction_status":"${status}"}`
  );
}

function webhookRequest(rawText: string): NextRequest {
  return new NextRequest("http://localhost/api/webhook/midtrans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: rawText,
  });
}

const mockProcess = vi.mocked(processMidtransNotification);

let errorSpy: { mock: { calls: unknown[][] } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("MIDTRANS_SERVER_KEY", TEST_KEY);
  mockProcess.mockResolvedValue({ outcome: "applied", to: "PAID" });
  const silent = () => {};
  errorSpy = vi.spyOn(console, "error").mockImplementation(silent) as unknown as {
    mock: { calls: unknown[][] };
  };
  vi.spyOn(console, "warn").mockImplementation(silent);
  vi.spyOn(console, "log").mockImplementation(silent);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function sumRoundedNaifCents(
  lines: Array<{ price: string; qty: number }>
): bigint {
  const TEN = BigInt(10);
  const HUNDRED = BigInt(100);
  const toCentsHalfUp = (text: string): bigint => {
    const m = /^(\d+)(?:\.(\d+))?$/.exec(text.trim());
    if (!m) throw new Error("harga uji tidak valid");
    const scale = (m[2] ?? "").length;
    const units = BigInt(`${m[1] ?? "0"}${m[2] ?? ""}`);
    if (scale <= 2) return units * TEN ** BigInt(2 - scale);
    const div = TEN ** BigInt(scale);
    return (units * HUNDRED + div / BigInt(2)) / div;
  };
  return lines.reduce((a, l) => a + toCentsHalfUp(l.price) * BigInt(l.qty), BigInt(0));
}

describe("verifyGrossAmount — normalisasi Decimal skala 2 (Req 4.1)", () => {
  it("'100000.00' vs '100000' cocok setelah normalisasi (bukan normalisasi Number)", () => {
    const items = [{ priceAtOrder: 100000, quantity: 1 }];
    const a = verifyGrossAmount("100000.00", items);
    const b = verifyGrossAmount("100000", items);
    expect(a.kind).toBe("match");
    expect(b.kind).toBe("match");
    if (a.kind === "match" && b.kind === "match") {
      expect(a.expected).toBe("100000.00");
      expect(b.expected).toBe("100000.00");
    }
  });

  it("50 baris @ Rp 33.335: sumExact cocok, sumRounded naif meleset (alasan larangan round per-baris)", () => {
    const lines = Array.from({ length: 50 }, () => ({ price: "33.335", qty: 1 }));
    const items = lines.map((l) => ({ priceAtOrder: l.price, quantity: l.qty }));
    const verdict = verifyGrossAmount("1666.75", items);
    expect(verdict.kind).toBe("match");
    expect(sumRoundedNaifCents(lines)).not.toBe(BigInt(166675));
    expect(sumRoundedNaifCents(lines)).toBe(BigInt(166700));
  });

  it("string tak-terparse ('Rp100rb', '12,5', '1e5', '') → mismatch, bukan throw", () => {
    const items = [{ priceAtOrder: 100000, quantity: 1 }];
    for (const bad of ["Rp100rb", "12,5", "1e5", "", "  ", "NaN", "Infinity", "-5"]) {
      const v = verifyGrossAmount(bad, items);
      expect(v.kind).toBe("mismatch");
    }
    expect(verifyGrossAmount(null, items).kind).toBe("mismatch");
    expect(verifyGrossAmount(undefined, items).kind).toBe("mismatch");
  });
});

describe("verifyGrossAmount — toleransi tunggal Req 18 (COUNT baris, cap Rp1)", () => {
  it("1 baris: selisih 0.50 cocok, 0.51 mismatch", () => {
    const items = [{ priceAtOrder: 100000, quantity: 1 }];
    expect(verifyGrossAmount("100000.50", items).kind).toBe("match");
    expect(verifyGrossAmount("100000.51", items).kind).toBe("mismatch");
  });

  it("2 baris: selisih 1.00 cocok, 1.01 mismatch", () => {
    const items = [
      { priceAtOrder: 100000, quantity: 1 },
      { priceAtOrder: 50000, quantity: 1 },
    ];
    expect(verifyGrossAmount("150001.00", items).kind).toBe("match");
    expect(verifyGrossAmount("150001.01", items).kind).toBe("mismatch");
  });

  it("≥2 baris toleransi di-cap 1.00 (50 baris: 1.00 cocok, 1.01 mismatch)", () => {
    const items = Array.from({ length: 50 }, () => ({
      priceAtOrder: 10000,
      quantity: 1,
    }));
    expect(verifyGrossAmount("500001.00", items).kind).toBe("match");
    expect(verifyGrossAmount("500001.01", items).kind).toBe("mismatch");
  });

  it("toleransi dihitung dari JUMLAH BARIS, bukan Σqty (1 baris qty 100 → tetap 0.50)", () => {
    const items = [{ priceAtOrder: 1000, quantity: 100 }];
    expect(verifyGrossAmount("100000.50", items).kind).toBe("match");
    expect(verifyGrossAmount("100000.51", items).kind).toBe("mismatch");
  });

  it("baris qty=0 dikecualikan dari hitungan (tidak menambah toleransi)", () => {
    const items = [
      { priceAtOrder: 100000, quantity: 1 },
      { priceAtOrder: 99999, quantity: 0 },
    ];
    expect(verifyGrossAmount("100000.50", items).kind).toBe("match");
    expect(verifyGrossAmount("100000.51", items).kind).toBe("mismatch");
  });

  it("nominal palsu pada order non-kosong → mismatch (bukan throw, bukan match)", () => {
    const items = [{ priceAtOrder: 250000, quantity: 2 }];
    const v = verifyGrossAmount("1.00", items);
    expect(v.kind).toBe("mismatch");
    if (v.kind === "mismatch") {
      expect(v.expected).toBe("500000.00");
    }
  });

  it("order berongkir: gross = items + ongkir server → match (amandemen review)", () => {
    const items = [{ priceAtOrder: 250000, quantity: 2 }];
    const v = verifyGrossAmount("515000.00", items, 15000);
    expect(v.kind).toBe("match");
    if (v.kind === "match") {
      expect(v.expected).toBe("515000.00");
      expect(v.shipping).toBe("15000.00");
    }
  });

  it("order berongkir: gross items-saja (ongkir dihilangkan) → mismatch", () => {
    const items = [{ priceAtOrder: 250000, quantity: 2 }];
    const v = verifyGrossAmount("500000.00", items, 15000);
    expect(v.kind).toBe("mismatch");
  });

  it("ongkir null/0 = tanpa ongkir (total = subtotal), pola payload lama/e2e", () => {
    const items = [{ priceAtOrder: 250000, quantity: 2 }];
    expect(verifyGrossAmount("500000.00", items, null).kind).toBe("match");
    expect(verifyGrossAmount("500000.00", items, 0).kind).toBe("match");
    expect(verifyGrossAmount("500000.00", items).kind).toBe("match");
  });
});

describe("verifyGrossAmount — invariant order-kosong (Req 4.2)", () => {
  it("0 baris → 'empty-order' (invariant, dipetakan route ke 500, bukan 200)", () => {
    expect(verifyGrossAmount("0.00", []).kind).toBe("empty-order");
    expect(
      verifyGrossAmount("100.00", [{ priceAtOrder: 50, quantity: 0 }]).kind
    ).toBe("empty-order");
  });
});

describe("higiene jalur uang — tanpa normalisasi Float di section TASK-027", () => {
  it("section TASK-027 di order-service.ts bebas parseFloat/Number()/toNumber()/Math.*", () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, "../../src/lib/order-service.ts"),
      "utf8"
    );
    const start = src.indexOf("export type GrossVerifyItem");
    const fnAt = src.indexOf("export function verifyGrossAmount(");
    const nextExport = src.indexOf("\nexport ", fnAt + 1);
    const stop = nextExport === -1 ? src.length : nextExport;
    expect(start).toBeGreaterThanOrEqual(0);
    expect(fnAt).toBeGreaterThan(start);
    expect(stop).toBeGreaterThan(fnAt);
    const section = src.slice(start, stop);
    for (const token of ["parseFloat", "Number(", "toNumber(", "Math."]) {
      expect(section, `token terlarang di section TASK-027: ${token}`).not.toContain(
        token
      );
    }
  });
});

describe("POST /api/webhook/midtrans — pemetaan outcome service → HTTP (Req 4.3, 14.x, 21.1)", () => {
  it("applied → 200 OK + gross MENTAH diteruskan ke service (tanpa normalisasi route)", async () => {
    const orderId = `gross-ok-${Date.now()}`;
    mockProcess.mockResolvedValue({ outcome: "applied", to: "PAID" });
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("OK");
    expect(mockProcess).toHaveBeenCalledWith({
      orderId,
      midtransTransactionId: TX_ID,
      transactionStatus: "settlement",
      grossAmount: gross,
    });
    expect(mockProcess).toHaveBeenCalledTimes(1);
  });

  it("recorded (pending tanpa transisi) → 200 OK", async () => {
    const orderId = `gross-rec-${Date.now()}`;
    mockProcess.mockResolvedValue({ outcome: "recorded" });
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross), "pending")));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("OK");
    expect(mockProcess).toHaveBeenCalledWith(
      expect.objectContaining({ orderId, transactionStatus: "pending" }),
    );
  });

  it("gross-mismatch → 200 {error} no-retry", async () => {
    const orderId = `gross-fake-${Date.now()}`;
    mockProcess.mockResolvedValue({
      outcome: "gross-mismatch",
      reason: "selisih melebihi toleransi",
    });
    const gross = "1.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  it("gross tak-terparse ('Rp500rb' + signature valid untuk string itu) → gross mentah diteruskan (service yang mismatch → 200)", async () => {
    const orderId = `gross-badstr-${Date.now()}`;
    mockProcess.mockResolvedValue({
      outcome: "gross-mismatch",
      reason: "gross_amount tak-terparse",
    });
    const gross = "Rp500rb";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(200);
    expect((await res.json()).error).toBeTruthy();
    expect(mockProcess).toHaveBeenCalledWith(
      expect.objectContaining({ grossAmount: "Rp500rb" }),
    );
  });

  it("duplicate (P2002 triple) → 200 {error: 'duplicate notification'}", async () => {
    const orderId = `gross-dup-${Date.now()}`;
    mockProcess.mockResolvedValue({ outcome: "duplicate" });
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(200);
    expect((await res.json()).error).toMatch(/duplicate notification/);
  });

  it("final-noop (order sudah final) → 200 {error} no-mutate", async () => {
    const orderId = `gross-final-${Date.now()}`;
    mockProcess.mockResolvedValue({ outcome: "final-noop", status: "PAID" });
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross), "expire")));
    expect(res.status).toBe(200);
    expect((await res.json()).error).toBeTruthy();
  });

  it("illegal-transition → 200 {error} (penolakan guard kelihatan, bukan 'OK' bungkam)", async () => {
    const orderId = `gross-ill-${Date.now()}`;
    mockProcess.mockResolvedValue({
      outcome: "illegal-transition",
      from: "PENDING_PAYMENT",
      to: "COMPLETED",
    });
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(200);
    expect((await res.json()).error).toBeTruthy();
  });

  it("not-found → 404", async () => {
    const orderId = `gross-404-${Date.now()}`;
    mockProcess.mockResolvedValue({ outcome: "not-found" });
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(404);
  });

  it("order 0-baris (empty-order invariant) → 500 + log error 'order tanpa item'", async () => {
    const orderId = `gross-empty-${Date.now()}`;
    mockProcess.mockImplementation(async () => {
      console.error(
        JSON.stringify({ message: "Webhook Midtrans: order tanpa item", orderId }),
      );
      return { outcome: "empty-order" };
    });
    const gross = "0.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBeTruthy();
    expect(errorSpy).toHaveBeenCalled();
    const logged = errorSpy.mock.calls.map((c) => String(c[0])).join("\n");
    expect(logged).toContain("tanpa item");
  });

  it("DB transient (service throw, mis. P2002 non-triple) → 500 + error log (Midtrans retry)", async () => {
    const orderId = `gross-dbfail-${Date.now()}`;
    mockProcess.mockRejectedValue(new Error("koneksi DB putus"));
    const gross = "500000.00";
    const res = await POST(webhookRequest(rawBody(orderId, STATUS_CODE, gross, sig(orderId, STATUS_CODE, gross))));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBeTruthy();
    expect(errorSpy).toHaveBeenCalled();
  });
});
