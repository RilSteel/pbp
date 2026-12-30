import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import { auth } from "@/auth";
import { GET } from "@/app/api/orders/[id]/route";
import { prisma } from "@/lib/prisma";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";
import { createOrder } from "@/lib/order-service";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

const mockAuth = vi.mocked(auth);

function session(userId: string, email: string, role = "user") {
  return { user: { id: userId, email, role } } as never;
}

function getRequest(id: string): NextRequest {
  return new NextRequest(`http://localhost/api/orders/${id}`);
}

const paramsOf = (id: string) => ({ params: Promise.resolve({ id }) });

describe("GET /api/orders/[id]: polling guard (TASK-006)", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("tanpa session → 401", async () => {
    mockAuth.mockResolvedValue(null as never);
    const res = await GET(getRequest("order-tak-ada"), paramsOf("order-tak-ada"));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Harus login dulu." });
  });

  it("user lain (bukan owner, bukan ADMIN) → 403 tanpa bocor total/token", async () => {
    const { user, order } = await (async () => {
      const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
      const order = await createOrder(user.id, {
        ...buildAddressInput(),
        channel: "ONLINE",
        paymentMethod: "midtrans",
      });
      return { user, order };
    })();
    void user;
    mockAuth.mockResolvedValue(session("user-lain", "lain@test.dev"));
    const res = await GET(getRequest(order.id), paramsOf(order.id));
    expect(res.status).toBe(403);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toEqual({ error: "Pesanan tidak ditemukan." });
    expect(body).not.toHaveProperty("total");
    expect(body).not.toHaveProperty("snapToken");
    expect(body).not.toHaveProperty("paymentTransactionId");
  });

  it("order id asing → 404", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    mockAuth.mockResolvedValue(session(user.id, user.email!));
    const res = await GET(getRequest("id-tak-ada-xyz"), paramsOf("id-tak-ada-xyz"));
    expect(res.status).toBe(404);
  });

  it("owner membaca DB yang ditulis webhook → 200 (status PAID)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      channel: "ONLINE",
      paymentMethod: "midtrans",
    });
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paymentStatus: "settlement",
        paymentTransactionId: "txn-webhook-1",
        paidAt: new Date(),
      },
    });
    mockAuth.mockResolvedValue(session(user.id, user.email!));
    const res = await GET(getRequest(order.id), paramsOf(order.id));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; paymentStatus: string };
    expect(body.status).toBe("PAID");
    expect(body.paymentStatus).toBe("settlement");
  });

  it("ADMIN membaca order milik user lain → 200", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      channel: "ONLINE",
      paymentMethod: "midtrans",
    });
    const admin = await prisma.user.create({
      data: { email: "admin@test.dev", name: "Admin", role: "ADMIN" },
    });
    mockAuth.mockResolvedValue(session(admin.id, admin.email!, "ADMIN"));
    const res = await GET(getRequest(order.id), paramsOf(order.id));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string };
    expect(body.id).toBe(order.id);
  });

  it("Snap order_id mismatch (IDOR) → server 403, bukan 200", async () => {
    const seeded = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const orderA = await createOrder(seeded.user.id, {
      ...buildAddressInput(),
      channel: "ONLINE",
      paymentMethod: "midtrans",
    });
    const other = await prisma.user.create({
      data: { email: "korban@test.dev", name: "Korban" },
    });
    mockAuth.mockResolvedValue(session(other.id, other.email!));
    const res = await GET(getRequest(orderA.id), paramsOf(orderA.id));
    expect(res.status).toBe(403);
  });
});
