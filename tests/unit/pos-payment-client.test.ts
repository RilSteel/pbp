import { describe, it, expect } from "vitest";
import {
  startPosMidtransPayment,
  PosSnapTokenError,
  type PosPaymentFetcher,
  type PosPaymentResponse,
} from "@/lib/pos-payment-client";

interface Call {
  url: string;
  init?: { method?: string; headers?: Record<string, string>; body?: string };
}

function mockFetcher(
  impl: (url: string, init?: Call["init"]) => unknown,
): PosPaymentFetcher & { calls: Call[] } {
  const calls: Call[] = [];
  const fn = (async (url: string, init?: Call["init"]) => {
    calls.push({ url, init });
    const payload = await impl(url, init);
    return {
      ok: true,
      status: 200,
      json: async () => payload,
    } as PosPaymentResponse;
  }) as PosPaymentFetcher & { calls: Call[] };
  fn.calls = calls;
  return fn;
}

function failWith(status: number, body: unknown): PosPaymentResponse {
  return { ok: false, status, json: async () => body };
}

const ORDER_ID = "order-asli-dari-server";
const IDEM_KEY = "uuid-idempotency-key";
const REDIRECT = "https://app.sandbox.midtrans.com/snap/v4/redirection/tok";

describe("pos-payment-client: urutan dan body alur kasir Midtrans", () => {
  it("POST /api/orders dulu (header Idempotency-Key + payload POS), lalu /api/payment/midtrans", async () => {
    const fetch = mockFetcher((url) =>
      url === "/api/orders"
        ? { id: ORDER_ID }
        : { snapToken: "tok", redirectUrl: REDIRECT, orderId: ORDER_ID },
    );
    const result = await startPosMidtransPayment(
      fetch,
      { recipientName: "POS Customer", recipientPhone: "081234567890" },
      IDEM_KEY,
    );
    expect(result).toEqual({ orderId: ORDER_ID, redirectUrl: REDIRECT });
    expect(fetch.calls.map((c) => c.url)).toEqual([
      "/api/orders",
      "/api/payment/midtrans",
    ]);

    expect(fetch.calls[0].init?.method).toBe("POST");
    expect(fetch.calls[0].init?.headers?.["Idempotency-Key"]).toBe(IDEM_KEY);
    expect(fetch.calls[0].init?.headers?.["Content-Type"]).toBe("application/json");
    expect(JSON.parse(fetch.calls[0].init!.body!)).toEqual({
      channel: "POS",
      paymentMethod: "midtrans",
      recipientName: "POS Customer",
      recipientPhone: "081234567890",
    });
  });

  it("body langkah (b) memuat id dari langkah (a), BUKAN idempotency key", async () => {
    const fetch = mockFetcher((url) =>
      url === "/api/orders"
        ? { id: ORDER_ID }
        : { snapToken: "tok", redirectUrl: REDIRECT, orderId: ORDER_ID },
    );
    await startPosMidtransPayment(fetch, { recipientName: "POS Customer" }, IDEM_KEY);
    const secondBody = JSON.parse(fetch.calls[1].init!.body!);
    expect(secondBody).toEqual({ orderId: ORDER_ID });
    expect(secondBody.orderId).not.toBe(IDEM_KEY);
  });

  it("gagal (b) → error membawa orderId; retry hanya mengulang (b) tanpa POST /api/orders lagi", async () => {
    const failing: PosPaymentFetcher = (async (url: string) => {
      if (url === "/api/orders") {
        return { ok: true, status: 200, json: async () => ({ id: ORDER_ID }) };
      }
      return failWith(500, { error: "Snap lagi gangguan." });
    }) as PosPaymentFetcher;

    const err = await startPosMidtransPayment(
      failing,
      { recipientName: "POS Customer" },
      IDEM_KEY,
    ).catch((e) => e);
    expect(err).toBeInstanceOf(PosSnapTokenError);
    expect((err as PosSnapTokenError).orderId).toBe(ORDER_ID);
    expect((err as Error).message).toBe("Snap lagi gangguan.");

    const retryCalls: string[] = [];
    const retryFetch = (async (url: string) => {
      retryCalls.push(url);
      if (url !== "/api/payment/midtrans") throw new Error("(a) tidak boleh dipanggil saat retry");
      return {
        ok: true,
        status: 200,
        json: async () => ({ redirectUrl: REDIRECT }),
      };
    }) as PosPaymentFetcher;
    const retried = await startPosMidtransPayment(
      retryFetch,
      { recipientName: "POS Customer" },
      IDEM_KEY,
      ORDER_ID,
    );
    expect(retryCalls).toEqual(["/api/payment/midtrans"]);
    expect(retried).toEqual({ orderId: ORDER_ID, redirectUrl: REDIRECT });
  });

  it("gagal (a) → (b) tidak pernah dipanggil", async () => {
    const called: string[] = [];
    const fetch = (async (url: string) => {
      called.push(url);
      if (url === "/api/orders") return failWith(400, { error: "No. HP wajib diisi." });
      throw new Error("(b) tidak boleh dipanggil");
    }) as PosPaymentFetcher;
    await expect(
      startPosMidtransPayment(fetch, { recipientName: "POS Customer" }, IDEM_KEY),
    ).rejects.toThrow("No. HP wajib diisi.");
    expect(called).toEqual(["/api/orders"]);
  });
});

describe("regresi perilaku lama (CheckoutForm handleMidtransPayment)", () => {
  it("logika lama mengirim UUID idempotency sebagai orderId TANPA POST /api/orders — pola yang selalu 404", async () => {
    const idempotencyKeyRef = { current: IDEM_KEY };
    const sent: { url: string; body: unknown }[] = [];
    const legacyFetch = (async (url: string, init?: { body?: string }) => {
      sent.push({ url, body: init?.body ? JSON.parse(init.body) : null });
      return { ok: false, status: 404, json: async () => ({ error: "Order tidak ditemukan." }) };
    }) as PosPaymentFetcher;

    const res = await legacyFetch("/api/payment/midtrans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: idempotencyKeyRef.current }),
    });

    expect(sent.map((s) => s.url)).toEqual(["/api/payment/midtrans"]);
    expect(sent).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ url: "/api/orders" })]),
    );
    expect((sent[0].body as { orderId: string }).orderId).toBe(IDEM_KEY);
    expect(res.status).toBe(404);
  });
});
