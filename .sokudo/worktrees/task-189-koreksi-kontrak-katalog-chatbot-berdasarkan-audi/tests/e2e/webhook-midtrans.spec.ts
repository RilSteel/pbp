import { test, expect } from "@playwright/test";
import crypto from "node:crypto";


const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "e2e-dummy-midtrans-key";

function signature(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${SERVER_KEY}`)
    .digest("hex");
}

test.describe("webhook midtrans — guard signature & payload", () => {
  test("200 {error} kalau field wajib hilang (no-retry, bukan 400)", async ({ request }) => {
    const res = await request.post("/api/webhook/midtrans", { data: {} });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  test("200 {error} kalau signature_key salah (dummy-compare, bukan 403)", async ({ request }) => {
    const res = await request.post("/api/webhook/midtrans", {
      data: {
        order_id: `e2e-order-${Date.now()}`,
        transaction_id: `e2e-tx-${Date.now()}`,
        transaction_status: "settlement",
        status_code: "200",
        gross_amount: "250000",
        signature_key: "0".repeat(128),
      },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  test("404 kalau signature valid tapi order tidak ada", async ({ request }) => {
    const orderId = `e2e-order-tidak-ada-${Date.now()}`;
    const res = await request.post("/api/webhook/midtrans", {
      data: {
        order_id: orderId,
        transaction_id: `e2e-tx-${Date.now()}`,
        transaction_status: "settlement",
        status_code: "200",
        gross_amount: "250000",
        signature_key: signature(orderId, "200", "250000"),
      },
    });
    expect(res.status()).toBe(404);
  });

  test("gross_amount mentah '250000.00' dipakai untuk hash (bukan normalisasi '250000')", async ({ request }) => {
    const orderId = `e2e-order-raw-${Date.now()}`;
    const res = await request.post("/api/webhook/midtrans", {
      data: {
        order_id: orderId,
        transaction_id: `e2e-tx-${Date.now()}`,
        transaction_status: "settlement",
        status_code: "200",
        gross_amount: "250000.00",
        signature_key: signature(orderId, "200", "250000.00"),
      },
    });
    expect(res.status()).toBe(404);
  });
});
