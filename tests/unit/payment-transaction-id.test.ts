import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";


const mockProcessNotif = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ outcome: "applied", to: "PAID" }),
);

vi.mock("@/lib/order-service", async (importOriginal) => {
  const mod =
    await importOriginal<typeof import("@/lib/order-service")>();
  return {
    ...mod,
    processMidtransNotification: mockProcessNotif,
  };
});

import { setPaymentTransactionIdOnce } from "@/lib/order-service";
import { processMidtransNotification } from "@/lib/order-service";
import { POST } from "@/app/api/webhook/midtrans/route";

const TEST_KEY = "unit-test-midtrans-server-key";
const STATUS_CODE = "200";
const TX_ID = "tx-029-pertama-9f3a";

function sig(orderId: string, statusCode: string, gross: string): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${gross}${TEST_KEY}`)
    .digest("hex");
}

function rawBody(
  orderId: string,
  txId: string,
  status = "settlement"
): string {
  const gross = "100000.00";
  return (
    `{"order_id":"${orderId}","status_code":"${STATUS_CODE}",` +
    `"gross_amount":"${gross}","signature_key":"${sig(orderId, STATUS_CODE, gross)}",` +
    `"transaction_id":"${txId}","transaction_status":"${status}"}`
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

function sectionTask029(): string {
  const src = fs.readFileSync(
    path.resolve(__dirname, "../../src/lib/order-service.ts"),
    "utf8"
  );
  const start = src.indexOf("export async function setPaymentTransactionIdOnce(");
  const stop = src.indexOf("export const PAYMENT_LOG_TRIPLE_KEY");
  expect(start, "fungsi setPaymentTransactionIdOnce hilang").toBeGreaterThanOrEqual(0);
  expect(stop, "penanda akhir setPaymentTransactionIdOnce hilang").toBeGreaterThan(start);
  return src.slice(start, stop);
}

describe("higiene guard atomik TASK-029 (Req 5.1–5.3)", () => {
  it("SQL terkunci: kondisi null hanya atas kolom paymentTransactionId", () => {
    const section = sectionTask029();
    expect(section).toContain('"paymentTransactionId" IS NULL');
  });

  it("menolak SQL yang memuat newValue IS NOT NULL (nilai baru = parameter, bukan kolom)", () => {
    const section = sectionTask029();
    expect(
      section,
      "varian terlarang: newValue IS NOT NULL"
    ).not.toContain("newValue IS NOT NULL");
  });

  it("menolak varian OR / COALESCE / CASE WHEN di dalam maupun luar transaksi", () => {
    const section = sectionTask029();
    expect(section, "varian terlarang: OR <operan>").not.toMatch(
      /\bOR\b\s*["\w(]/
    );
    expect(section, "varian terlarang: OR newValue").not.toContain(
      "OR newValue"
    );
    expect(section, "varian terlarang: COALESCE").not.toMatch(/\bCOALESCE\b/i);
    expect(section, "varian terlarang: CASE WHEN").not.toMatch(
      /\bCASE\b\s+\bWHEN\b/i
    );
  });

  it("guard aplikasi terpisah if (!newValue) sebelum query", () => {
    const section = sectionTask029();
    expect(section).toContain("if (!newValue)");
  });
});

describe("setPaymentTransactionIdOnce — perilaku guard (tx mock, tanpa DB)", () => {
  function fakeTx() {
    return { $executeRaw: vi.fn().mockResolvedValue(1) } as unknown as Parameters<
      typeof setPaymentTransactionIdOnce
    >[0];
  }

  it("null/absent/string kosong → skip tanpa query (nilai ada dipertahankan)", async () => {
    for (const bad of [null, undefined, ""]) {
      const tx = fakeTx();
      const affected = await setPaymentTransactionIdOnce(tx, "order-1", bad);
      expect(affected).toBe(0);
      expect(tx.$executeRaw).not.toHaveBeenCalled();
    }
  });

  it("nilai benar → satu query UPDATE terkunci, kembalikan affected", async () => {
    const tx = fakeTx();
    const affected = await setPaymentTransactionIdOnce(tx, "order-1", TX_ID);
    expect(affected).toBe(1);
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/webhook/midtrans — pemetaan transaction_id (Req 5.1, 21.1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("MIDTRANS_SERVER_KEY", TEST_KEY);
    mockProcess.mockResolvedValue({ outcome: "applied", to: "PAID" });
    const silent = () => {};
    vi.spyOn(console, "warn").mockImplementation(silent);
    vi.spyOn(console, "error").mockImplementation(silent);
    vi.spyOn(console, "log").mockImplementation(silent);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("settlement → transaction_id asli diteruskan ke boundary tx (bukan orderId), tanpa tulis luar-tx", async () => {
    const orderId = `txmap-ok-${Date.now()}`;
    const res = await POST(webhookRequest(rawBody(orderId, TX_ID)));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("OK");
    expect(mockProcess).toHaveBeenCalledTimes(1);
    expect(mockProcess).toHaveBeenCalledWith({
      orderId,
      midtransTransactionId: TX_ID,
      transactionStatus: "settlement",
      grossAmount: "100000.00",
    });
    const arg = mockProcess.mock.calls[0]?.[0] as
      | { midtransTransactionId?: string }
      | undefined;
    expect(arg?.midtransTransactionId).not.toBe(orderId);
    expect(arg?.midtransTransactionId).toBe(TX_ID);
  });

  it("pending → tetap diteruskan ke boundary tx (dicatat dalam tx yang sama meski tanpa transisi)", async () => {
    const orderId = `txmap-pending-${Date.now()}`;
    mockProcess.mockResolvedValue({ outcome: "recorded" });
    const res = await POST(
      webhookRequest(rawBody(orderId, "tx-029-pending-1b2c", "pending"))
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("OK");
    expect(mockProcess).toHaveBeenCalledWith({
      orderId,
      midtransTransactionId: "tx-029-pending-1b2c",
      transactionStatus: "pending",
      grossAmount: "100000.00",
    });
  });
});
