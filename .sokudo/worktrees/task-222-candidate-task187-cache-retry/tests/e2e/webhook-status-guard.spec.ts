import { test, expect, type APIRequestContext } from "@playwright/test";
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

const PREFIX = `e2e-guard-${Date.now()}`;

function db() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: TEST_URL }),
  });
}

async function buatParfum(prisma: PrismaClient, tag: string) {
  const brand = await prisma.brand.create({
    data: { name: `${PREFIX}-brand-${tag}`, slug: `${PREFIX}-brand-${tag}` },
  });
  return prisma.parfum.create({
    data: {
      name: `${PREFIX}-parfum-${tag}`,
      slug: `${PREFIX}-parfum-${tag}`,
      brandId: brand.id,
      rating: 0,
      longevityLabel: "Sedang",
      emoji: "🧴",
      bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
      concentration: "Eau de Parfum",
      sillage: "Sedang",
      gender: "UNISEX",
      description: "Parfum guard test.",
      price: 250000,
      volume: 100,
      stock: 10,
    },
  });
}

async function buatOrder(
  prisma: PrismaClient,
  tag: string,
  status: "PENDING_PAYMENT" | "SHIPPED"
) {
  const parfum = await buatParfum(prisma, tag);
  await prisma.parfum.update({
    where: { id: parfum.id },
    data: { stock: { decrement: 1 } },
  });
  const order = await prisma.order.create({
    data: {
      id: `${PREFIX}-${tag}`,
      status,
      channel: "ONLINE",
      recipientName: "E2E Guard",
      subtotal: 250000,
      shippingCost: null,
      total: 250000,
      paidAt: new Date(),
      shippedAt: status === "SHIPPED" ? new Date() : null,
      items: {
        create: {
          parfumId: parfum.id,
          parfumName: parfum.name,
          priceAtOrder: 250000,
          quantity: 1,
        },
      },
    },
  });
  const historyBefore = await prisma.orderStatusHistory.count({
    where: { orderId: order.id },
  });
  return { order, parfum, historyBefore };
}

async function kirimWebhook(
  request: APIRequestContext,
  orderId: string,
  transactionStatus: string,
  gross: string
) {
  return request.post("/api/webhook/midtrans", {
    data: {
      order_id: orderId,
      transaction_id: `${PREFIX}-tx-${orderId}`,
      transaction_status: transactionStatus,
      status_code: "200",
      gross_amount: gross,
      signature_key: signature(orderId, "200", gross),
    },
  });
}

test.describe("webhook midtrans — guard transisi status SHIPPED final (TASK-048)", () => {
  test.afterAll(async () => {
    const prisma = db();
    try {
      await prisma.order.deleteMany({ where: { id: { startsWith: PREFIX } } });
      await prisma.parfum.deleteMany({ where: { slug: { startsWith: PREFIX } } });
      await prisma.brand.deleteMany({ where: { slug: { startsWith: PREFIX } } });
    } finally {
      await prisma.$disconnect();
    }
  });

  test("SHIPPED + expire → 200 {error}, status tetap SHIPPED, stok tidak bertambah", async ({
    request,
  }) => {
    const prisma = db();
    try {
      const { order, parfum, historyBefore } = await buatOrder(prisma, "shipped-expire", "SHIPPED");
      const res = await kirimWebhook(request, order.id, "expire", "250000.00");
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.error).toBeTruthy();

      const after = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
      expect(after.status).toBe("SHIPPED");
      expect(after.cancelledAt).toBeNull();
      expect(after.paymentStatus).toBeNull();
      expect(
        await prisma.orderStatusHistory.count({ where: { orderId: order.id } })
      ).toBe(historyBefore);

      const stok = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
      expect(stok.stock).toBe(9);
    } finally {
      await prisma.$disconnect();
    }
  });

  test("SHIPPED + settlement → 200 {error}, tetap SHIPPED (guard umum non-PENDING)", async ({
    request,
  }) => {
    const prisma = db();
    try {
      const { order, parfum } = await buatOrder(prisma, "shipped-settle", "SHIPPED");
      const res = await kirimWebhook(request, order.id, "settlement", "250000.00");
      expect(res.status()).toBe(200);
      expect((await res.json()).error).toBeTruthy();

      const after = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
      expect(after.status).toBe("SHIPPED");
      const stok = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
      expect(stok.stock).toBe(9);
    } finally {
      await prisma.$disconnect();
    }
  });

  test("PENDING_PAYMENT + expire → 200 OK, jadi CANCELLED, stok balik (pipeline jalan)", async ({
    request,
  }) => {
    const prisma = db();
    try {
      const { order, parfum } = await buatOrder(prisma, "pending-expire", "PENDING_PAYMENT");
      const res = await kirimWebhook(request, order.id, "expire", "250000.00");
      expect(res.status()).toBe(200);
      expect(await res.text()).toBe("OK");

      const after = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
      expect(after.status).toBe("CANCELLED");
      expect(after.paymentStatus).toBe("expire");

      const stok = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
      expect(stok.stock).toBe(10);
    } finally {
      await prisma.$disconnect();
    }
  });
});
