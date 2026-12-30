import { test, expect } from "@playwright/test";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";


const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "e2e-dummy-midtrans-key";
const TEST_URL =
  process.env.TEST_DATABASE_URL ??
  "postgres://postgres:postgres@127.0.0.1:5433/fhreiz_test";

function signature(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${SERVER_KEY}`)
    .digest("hex");
}

const PREFIX = `e2e-gross-${Date.now()}`;

function db() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: TEST_URL }),
  });
}

async function buatOrder(
  prisma: PrismaClient,
  id: string,
  lines: Array<{ price: number; qty: number }>,
  shippingCost: number | null = null
) {
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  return prisma.order.create({
    data: {
      id,
      status: "PENDING_PAYMENT",
      channel: "ONLINE",
      recipientName: "E2E Gross",
      subtotal,
      shippingCost,
      total: subtotal + (shippingCost ?? 0),
      items: {
        create: lines.map((l, i) => ({
          parfumName: `E2E Parfum ${i}`,
          priceAtOrder: l.price,
          quantity: l.qty,
        })),
      },
    },
  });
}

test.describe("webhook midtrans — verifikasi gross_amount (TASK-027)", () => {
  test.afterAll(async () => {
    const prisma = db();
    try {
      await prisma.order.deleteMany({ where: { id: { startsWith: PREFIX } } });
    } finally {
      await prisma.$disconnect();
    }
  });

  test("gross cocok → 200 OK dan order jadi PAID", async ({ request }) => {
    const orderId = `${PREFIX}-ok`;
    const prisma = db();
    try {
      await buatOrder(prisma, orderId, [{ price: 250000, qty: 2 }]);
      const gross = "500000.00";
      const res = await request.post("/api/webhook/midtrans", {
        data: {
          order_id: orderId,
          transaction_id: `${PREFIX}-tx-ok`,
          transaction_status: "settlement",
          status_code: "200",
          gross_amount: gross,
          signature_key: signature(orderId, "200", gross),
        },
      });
      expect(res.status()).toBe(200);
      expect(await res.text()).toBe("OK");
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order.status).toBe("PAID");
      expect(order.paymentStatus).toBe("settlement");
    } finally {
      await prisma.$disconnect();
    }
  });

  test("gross palsu → 200 {error}, status tetap PENDING_PAYMENT (no-mutate)", async ({
    request,
  }) => {
    const orderId = `${PREFIX}-fake`;
    const prisma = db();
    try {
      await buatOrder(prisma, orderId, [{ price: 250000, qty: 2 }]);
      const gross = "1.00";
      const res = await request.post("/api/webhook/midtrans", {
        data: {
          order_id: orderId,
          transaction_id: `${PREFIX}-tx-fake`,
          transaction_status: "settlement",
          status_code: "200",
          gross_amount: gross,
          signature_key: signature(orderId, "200", gross),
        },
      });
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.error).toBeTruthy();
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order.status).toBe("PENDING_PAYMENT");
      expect(order.paymentStatus).toBeNull();
    } finally {
      await prisma.$disconnect();
    }
  });

  test("order tanpa item → 500 invariant", async ({ request }) => {
    const orderId = `${PREFIX}-empty`;
    const prisma = db();
    try {
      await buatOrder(prisma, orderId, []);
      const gross = "0.00";
      const res = await request.post("/api/webhook/midtrans", {
        data: {
          order_id: orderId,
          transaction_id: `${PREFIX}-tx-empty`,
          transaction_status: "settlement",
          status_code: "200",
          gross_amount: gross,
          signature_key: signature(orderId, "200", gross),
        },
      });
      expect(res.status()).toBe(500);
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order.status).toBe("PENDING_PAYMENT");
    } finally {
      await prisma.$disconnect();
    }
  });

  test("order berongkir: gross = items + ongkir server → 200 OK dan PAID", async ({
    request,
  }) => {
    const orderId = `${PREFIX}-ship`;
    const prisma = db();
    try {
      await buatOrder(prisma, orderId, [{ price: 250000, qty: 2 }], 15000);
      const gross = "515000.00";
      const res = await request.post("/api/webhook/midtrans", {
        data: {
          order_id: orderId,
          transaction_id: `${PREFIX}-tx-ship`,
          transaction_status: "settlement",
          status_code: "200",
          gross_amount: gross,
          signature_key: signature(orderId, "200", gross),
        },
      });
      expect(res.status()).toBe(200);
      expect(await res.text()).toBe("OK");
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order.status).toBe("PAID");
    } finally {
      await prisma.$disconnect();
    }
  });

  test("order berongkir: gross items-saja → 200 {error}, tetap PENDING_PAYMENT", async ({
    request,
  }) => {
    const orderId = `${PREFIX}-noship`;
    const prisma = db();
    try {
      await buatOrder(prisma, orderId, [{ price: 250000, qty: 2 }], 15000);
      const gross = "500000.00";
      const res = await request.post("/api/webhook/midtrans", {
        data: {
          order_id: orderId,
          transaction_id: `${PREFIX}-tx-noship`,
          transaction_status: "settlement",
          status_code: "200",
          gross_amount: gross,
          signature_key: signature(orderId, "200", gross),
        },
      });
      expect(res.status()).toBe(200);
      expect((await res.json()).error).toBeTruthy();
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order.status).toBe("PENDING_PAYMENT");
    } finally {
      await prisma.$disconnect();
    }
  });
});
