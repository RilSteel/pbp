import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "node:crypto";
import { NextRequest } from "next/server";


const verifySpy = vi.hoisted(() => vi.fn());

vi.mock("@/lib/midtrans-service", async (importOriginal) => {
  const mod =
    await importOriginal<typeof import("@/lib/midtrans-service")>();
  return {
    ...mod,
    verifySignature: (
      ...args: [string, string, string, string]
    ): boolean => {
      verifySpy(...args);
      return mod.verifySignature(...args);
    },
  };
});

const mockProcessNotif = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ outcome: "not-found" }),
);

vi.mock("@/lib/order-service", () => ({
  transitionOrder: vi.fn(),
  processMidtransNotification: mockProcessNotif,
}));

import { processMidtransNotification } from "@/lib/order-service";
import {
  verifySignature,
  tryHexTo64,
  dummy64,
  MidtransConfigError,
} from "@/lib/midtrans-service";
import { webhookSchema } from "@/lib/validation";
import { POST } from "@/app/api/webhook/midtrans/route";

const TEST_KEY = "unit-test-midtrans-server-key";
const ORDER_ID = "ORD-UNIT-1";
const STATUS_CODE = "200";
const GROSS_RAW = "100000.00";
const GROSS_NORMALIZED = "100000";
const TX_ID = "tx-unit-1";

function sig(
  orderId: string,
  statusCode: string,
  gross: string,
  key: string = TEST_KEY
): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${gross}${key}`)
    .digest("hex");
}

function rawBody(
  orderId: string,
  statusCode: string,
  gross: string,
  signature: string
): string {
  return (
    `{"order_id":"${orderId}","status_code":"${statusCode}",` +
    `"gross_amount":"${gross}","signature_key":"${signature}",` +
    `"transaction_id":"${TX_ID}","transaction_status":"settlement"}`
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

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("MIDTRANS_SERVER_KEY", TEST_KEY);
  mockProcess.mockResolvedValue({ outcome: "not-found" });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("webhookSchema — validasi bentuk (Task 1.1)", () => {
  const valid = {
    order_id: ORDER_ID,
    status_code: STATUS_CODE,
    gross_amount: GROSS_RAW,
    signature_key: sig(ORDER_ID, STATUS_CODE, GROSS_RAW),
    transaction_id: TX_ID,
    transaction_status: "settlement",
  };

  it("menerima payload valid BESERTA field tambahan Midtrans (non-strict)", () => {
    const result = webhookSchema.safeParse({
      ...valid,
      payment_type: "qris",
      transaction_time: "2026-09-19 10:00:00",
      fraud_status: "accept",
    });
    expect(result.success).toBe(true);
  });

  it("menolak payload tanpa order_id", () => {
    const tanpaOrder: Record<string, unknown> = { ...valid };
    delete tanpaOrder.order_id;
    expect(webhookSchema.safeParse(tanpaOrder).success).toBe(false);
  });

  it("menolak gross_amount angka (tanpa coerce — string mentah saja)", () => {
    expect(
      webhookSchema.safeParse({ ...valid, gross_amount: 100000 }).success
    ).toBe(false);
  });

  it("menolak signature_key 127/129 char (length 128 terkunci)", () => {
    expect(
      webhookSchema.safeParse({ ...valid, signature_key: "a".repeat(127) })
        .success
    ).toBe(false);
    expect(
      webhookSchema.safeParse({ ...valid, signature_key: "a".repeat(129) })
        .success
    ).toBe(false);
  });

  it("meloloskan signature_key non-hex 128 char di level skema (gugur di verify, bukan di sini)", () => {
    expect(
      webhookSchema.safeParse({ ...valid, signature_key: "z".repeat(128) })
        .success
    ).toBe(true);
  });
});

describe("verifySignature / tryHexTo64 — hash-then-compare 64-byte (Task 1.2)", () => {
  it("signature valid → true", () => {
    expect(
      verifySignature(
        ORDER_ID,
        STATUS_CODE,
        GROSS_RAW,
        sig(ORDER_ID, STATUS_CODE, GROSS_RAW)
      )
    ).toBe(true);
  });

  it("signature salah → false via jalur dummy", () => {
    expect(
      verifySignature(ORDER_ID, STATUS_CODE, GROSS_RAW, "0".repeat(128))
    ).toBe(false);
  });

  it("127/129 char dan non-hex → false DAN tidak throw", () => {
    const cases = ["a".repeat(127), "a".repeat(129), "z".repeat(128), ""];
    for (const bad of cases) {
      expect(() =>
        verifySignature(ORDER_ID, STATUS_CODE, GROSS_RAW, bad)
      ).not.toThrow();
      expect(verifySignature(ORDER_ID, STATUS_CODE, GROSS_RAW, bad)).toBe(
        false
      );
    }
  });

  it("tryHexTo64 mengembalikan null untuk format invalid, buffer 64-byte untuk hex 128", () => {
    expect(tryHexTo64("a".repeat(127))).toBeNull();
    expect(tryHexTo64("z".repeat(128))).toBeNull();
    const buf = tryHexTo64("a".repeat(128));
    expect(buf).not.toBeNull();
    expect(buf!.length).toBe(64);
    expect(dummy64.length).toBe(64);
  });

  it("secret hilang → throw MidtransConfigError (route memetakan ke 500, bukan 200)", () => {
    vi.stubEnv("MIDTRANS_SERVER_KEY", "");
    expect(() =>
      verifySignature(
        ORDER_ID,
        STATUS_CODE,
        GROSS_RAW,
        sig(ORDER_ID, STATUS_CODE, GROSS_RAW, TEST_KEY)
      )
    ).toThrow(MidtransConfigError);
  });

  it("hash memakai string mentah: sig('100000.00') valid, sig('100000') tidak", () => {
    expect(
      verifySignature(
        ORDER_ID,
        STATUS_CODE,
        GROSS_RAW,
        sig(ORDER_ID, STATUS_CODE, GROSS_RAW)
      )
    ).toBe(true);
    expect(
      verifySignature(
        ORDER_ID,
        STATUS_CODE,
        GROSS_RAW,
        sig(ORDER_ID, STATUS_CODE, GROSS_NORMALIZED)
      )
    ).toBe(false);
  });
});

describe("POST /api/webhook/midtrans — preservasi raw + kontrak 200 (Task 1.1)", () => {
  it("payload tanpa order_id → 200 {error}, tanpa mutasi DB, tanpa verify hash", async () => {
    const raw =
      `{"status_code":"${STATUS_CODE}","gross_amount":"${GROSS_RAW}",` +
      `"signature_key":"${"0".repeat(128)}",` +
      `"transaction_id":"${TX_ID}","transaction_status":"settlement"}`;
    const res = await POST(webhookRequest(raw));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.error).toBeTruthy();
    expect(mockProcess).not.toHaveBeenCalled();
    expect(verifySpy).not.toHaveBeenCalled();
  });

  it("gross_amount '100000.00' → hash dipanggil dengan string rawText-derived, bukan hasil normalisasi", async () => {
    const good = sig(ORDER_ID, STATUS_CODE, GROSS_RAW);
    const res = await POST(webhookRequest(rawBody(ORDER_ID, STATUS_CODE, GROSS_RAW, good)));
    expect(res.status).toBe(404);
    expect(verifySpy).toHaveBeenCalledWith(
      ORDER_ID,
      STATUS_CODE,
      GROSS_RAW,
      good
    );
    const grossArg = verifySpy.mock.calls[0][2] as string;
    expect(grossArg).toBe("100000.00");
    expect(grossArg).not.toBe(GROSS_NORMALIZED);
  });

  it("signature dari gross ternormalisasi ('100000') → 200 Invalid signature, DB tidak tersentuh", async () => {
    const bad = sig(ORDER_ID, STATUS_CODE, GROSS_NORMALIZED);
    const res = await POST(webhookRequest(rawBody(ORDER_ID, STATUS_CODE, GROSS_RAW, bad)));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ error: "Invalid signature" });
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("signature salah (zeros) → jalur dummy + 200 kategori 401, DB tidak tersentuh", async () => {
    const res = await POST(
      webhookRequest(rawBody(ORDER_ID, STATUS_CODE, GROSS_RAW, "0".repeat(128)))
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ error: "Invalid signature" });
    expect(mockProcess).not.toHaveBeenCalled();
  });

  it("secret hilang → 500 (fail-closed, bukan dummy-compare 200)", async () => {
    vi.stubEnv("MIDTRANS_SERVER_KEY", "");
    const res = await POST(
      webhookRequest(
        rawBody(ORDER_ID, STATUS_CODE, GROSS_RAW, "0".repeat(128))
      )
    );
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});
