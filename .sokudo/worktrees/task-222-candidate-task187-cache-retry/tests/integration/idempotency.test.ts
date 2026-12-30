import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { IdempotencyError } from "@/lib/idempotency-errors";
import {
  handleIdempotency,
  completeIdempotency,
  cleanupExpiredIdempotencyKeys,
} from "@/lib/idempotency-service";
import { resetDb, unique, seedProduct, buildAddressInput } from "../helpers/db";
import { GET as cleanupCron } from "@/app/api/cron/cleanup-idempotency/route";
import { POST as ordersPost } from "@/app/api/orders/route";
import { auth } from "@/auth";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));


const SALT = "salt-uji-integ";
const ROUTE = "/api/orders";

function ctx(overrides: Record<string, unknown> = {}) {
  return {
    userId: `user-${crypto.randomUUID()}`,
    clientIp: "1.2.3.4",
    userAgent: "Mozilla/5.0 Chrome/126.0.0.0",
    acceptLanguage: "id-ID",
    route: ROUTE,
    salt: SALT,
    ...overrides,
  };
}

async function backdateKey(
  key: string,
  createdAgo: string,
  expiresAt: Date,
): Promise<void> {
  await prisma.$executeRawUnsafe(
    `UPDATE "idempotency_keys" SET "createdAt" = NOW() - INTERVAL '${createdAgo}', "expiresAt" = $1 WHERE "key" = $2`,
    expiresAt,
    key,
  );
}

const liveExpiry = () => new Date(Date.now() + 23 * 60 * 60 * 1000);
const pastExpiry = () => new Date(Date.now() - 60 * 1000);

async function makeUser() {
  return prisma.user.create({
    data: { email: `${unique("idem-user")}@test.dev`, name: "User Idem" },
  });
}

describe("migrasi idempotency_keys", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("index expiresAt ada (syarat cleanup tanpa full scan)", async () => {
    const rows = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname FROM pg_indexes
      WHERE tablename = 'idempotency_keys' AND indexdef LIKE '%("expiresAt")%'
    `;
    expect(rows.length).toBeGreaterThan(0);
  });
});

describe("handleIdempotency: klaim baru + progres", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("key baru → proceed + baris PENDING dengan expiresAt ≈ +24 jam", async () => {
    const user = await makeUser();
    const key = crypto.randomUUID();
    const out = await handleIdempotency(key, ctx({ userId: user.id }));
    expect(out.action).toBe("proceed");

    const row = await prisma.idempotencyKey.findUniqueOrThrow({
      where: { key },
    });
    expect(row.status).toBe("PENDING");
    expect(row.orderId).toBeNull();
    const ttlMs = row.expiresAt.getTime() - row.createdAt.getTime();
    expect(ttlMs).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(ttlMs).toBeLessThan(25 * 60 * 60 * 1000);
  });

  it("klaim ulang <5 mnt pemilik sama → IN_PROGRESS + Retry-After", async () => {
    const user = await makeUser();
    const key = crypto.randomUUID();
    const c = ctx({ userId: user.id });
    expect((await handleIdempotency(key, c)).action).toBe("proceed");
    try {
      await handleIdempotency(key, c);
      expect.unreachable("harus throw IN_PROGRESS");
    } catch (err) {
      expect(err).toBeInstanceOf(IdempotencyError);
      expect((err as IdempotencyError).code).toBe("IN_PROGRESS");
      expect((err as IdempotencyError).retryAfterSeconds).toBeGreaterThan(0);
    }
  });

  it("PENDING + orderId NOT NULL → replay existing tanpa update", async () => {
    const user = await makeUser();
    const key = crypto.randomUUID();
    const c = ctx({ userId: user.id });
    await handleIdempotency(key, c);
    const created = await prisma.order.create({
      data: { userId: user.id, subtotal: 100000, total: 100000 },
    });
    const orderId = created.id;
    await completeIdempotency(key, orderId);

    const before = await prisma.idempotencyKey.findUniqueOrThrow({
      where: { key },
    });
    const out = await handleIdempotency(key, c);
    expect(out).toEqual({ action: "replay", orderId });
    const after = await prisma.idempotencyKey.findUniqueOrThrow({
      where: { key },
    });
    expect(after.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    expect(after.createdAt.getTime()).toBe(before.createdAt.getTime());
  });

  it("2 worker konkuren key baru → satu proceed, satu IN_PROGRESS", async () => {
    const user = await makeUser();
    const key = crypto.randomUUID();
    const c = ctx({ userId: user.id });
    const [a, b] = await Promise.allSettled([
      handleIdempotency(key, c),
      handleIdempotency(key, c),
    ]);
    const actions = [a, b].map((r) =>
      r.status === "fulfilled"
        ? r.value.action
        : (r.reason as IdempotencyError).code,
    );
    expect(actions).toContain("proceed");
    expect(actions).toContain("IN_PROGRESS");
    expect(await prisma.idempotencyKey.count({ where: { key } })).toBe(1);
  });
});

describe("handleIdempotency: kepemilikan login/guest", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("hijack login (beda userId) → OWNERSHIP 409", async () => {
    const key = crypto.randomUUID();
    const korban = await makeUser();
    const penyerang = await makeUser();
    await handleIdempotency(key, ctx({ userId: korban.id }));
    try {
      await handleIdempotency(
        key,
        ctx({ userId: penyerang.id, clientIp: "1.2.3.4" }),
      );
      expect.unreachable("harus throw OWNERSHIP");
    } catch (err) {
      expect(err).toBeInstanceOf(IdempotencyError);
      expect((err as IdempotencyError).code).toBe("OWNERSHIP");
    }
  });

  it("hijack guest (beda IP) → OWNERSHIP 409", async () => {
    const key = crypto.randomUUID();
    await handleIdempotency(key, ctx({ userId: null, clientIp: "1.2.3.4" }));
    try {
      await handleIdempotency(key, ctx({ userId: null, clientIp: "9.9.9.9" }));
      expect.unreachable("harus throw OWNERSHIP");
    } catch (err) {
      expect((err as IdempotencyError).code).toBe("OWNERSHIP");
    }
  });

  it("guest tanpa IP: sidik fallback deterministik — UA sama lolos, UA beda ditolak", async () => {
    const key = crypto.randomUUID();
    const guest = {
      userId: null,
      clientIp: null,
      userAgent: "Mozilla/5.0 Chrome/126.0.0.0",
      acceptLanguage: "id-ID",
      route: ROUTE,
      salt: SALT,
    };
    expect((await handleIdempotency(key, guest)).action).toBe("proceed");
    try {
      await handleIdempotency(key, guest);
      expect.unreachable("harus throw IN_PROGRESS");
    } catch (err) {
      expect((err as IdempotencyError).code).toBe("IN_PROGRESS");
    }
    try {
      await handleIdempotency(key, {
        ...guest,
        userAgent: "Mozilla/5.0 Firefox/126.0",
      });
      expect.unreachable("harus throw OWNERSHIP");
    } catch (err) {
      expect((err as IdempotencyError).code).toBe("OWNERSHIP");
    }
  });
});

describe("handleIdempotency: expiry vs reclaim", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("expired + PENDING + umur <5 mnt → EXPIRED 422 (bukan 409)", async () => {
    const user = await makeUser();
    const key = crypto.randomUUID();
    const c = ctx({ userId: user.id });
    await handleIdempotency(key, c);
    await backdateKey(key, "1 minute", pastExpiry());
    try {
      await handleIdempotency(key, c);
      expect.unreachable("harus throw EXPIRED");
    } catch (err) {
      expect((err as IdempotencyError).code).toBe("EXPIRED");
    }
  });

  it("reclaim ≥5 mnt + hidup → proceed, createdAt TIDAK berubah (audit)", async () => {
    const user = await makeUser();
    const key = crypto.randomUUID();
    const c = ctx({ userId: user.id, clientIp: "1.2.3.4" });
    await handleIdempotency(key, c);
    const before = await prisma.idempotencyKey.findUniqueOrThrow({
      where: { key },
    });
    await backdateKey(key, "6 minutes", liveExpiry());

    const out = await handleIdempotency(
      key,
      ctx({ userId: c.userId, clientIp: "5.6.7.8" }),
    );
    expect(out.action).toBe("proceed");
    const after = await prisma.idempotencyKey.findUniqueOrThrow({
      where: { key },
    });
    expect(after.createdAt.getTime()).toBeLessThan(before.createdAt.getTime());
    expect(after.clientIp).toBe("5.6.7.8");
    expect(after.status).toBe("PENDING");
  });
});

describe("cleanupExpiredIdempotencyKeys + cron", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("CRON_SECRET", "cron-uji-123");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("expired terhapus, yang hidup utuh", async () => {
    const user = await makeUser();
    const c = ctx({ userId: user.id });
    const dead = crypto.randomUUID();
    const live = crypto.randomUUID();
    await handleIdempotency(dead, c);
    await handleIdempotency(live, c);
    await backdateKey(dead, "25 hours", pastExpiry());

    const { deleted } = await cleanupExpiredIdempotencyKeys();
    expect(deleted).toBe(1);
    expect(
      await prisma.idempotencyKey.findUnique({ where: { key: dead } }),
    ).toBeNull();
    expect(
      await prisma.idempotencyKey.findUnique({ where: { key: live } }),
    ).not.toBeNull();
  });

  it("batch >1000 ter-paging sampai habis", async () => {
    const user = await makeUser();
    const c = ctx({ userId: user.id });
    for (let i = 0; i < 5; i++) {
      const key = crypto.randomUUID();
      await handleIdempotency(key, c);
      await backdateKey(key, "25 hours", pastExpiry());
    }
    let total = 0;
    let guard = 0;
    while (guard++ < 10) {
      const { deleted } = await cleanupExpiredIdempotencyKeys(2);
      total += deleted;
      if (deleted === 0) break;
    }
    expect(total).toBe(5);
    expect(await prisma.idempotencyKey.count()).toBe(0);
  });

  it("cron: secret salah/hilang → 401; benar → hapus expired", async () => {
    const user = await makeUser();
    const dead = crypto.randomUUID();
    await handleIdempotency(dead, ctx({ userId: user.id }));
    await backdateKey(dead, "25 hours", pastExpiry());

    const wrong = new NextRequest(
      "http://localhost/api/cron/cleanup-idempotency",
      { headers: { Authorization: "Bearer salah" } },
    );
    expect((await cleanupCron(wrong)).status).toBe(401);
    expect(
      await prisma.idempotencyKey.findUnique({ where: { key: dead } }),
    ).not.toBeNull();

    const ok = new NextRequest("http://localhost/api/cron/cleanup-idempotency", {
      headers: { Authorization: "Bearer cron-uji-123" },
    });
    const res = await cleanupCron(ok);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ deleted: 1 });
  });
});

describe("route POST /api/orders: header wajib", () => {
  beforeEach(async () => {
    await resetDb();
    vi.mocked(auth).mockResolvedValue({
      user: { id: unique("u"), email: "a@b.c" },
    } as never);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("tanpa header / key 'abc' → 400 MISSING_KEY tanpa sentuh DB", async () => {
    for (const key of [undefined, "abc"]) {
      const headers: Record<string, string> = {};
      if (key !== undefined) headers["Idempotency-Key"] = key;
      const req = new NextRequest("http://localhost/api/orders", {
        method: "POST",
        headers,
        body: JSON.stringify({ recipientName: "X" }),
      });
      const res = await ordersPost(req);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: "Idempotency-Key UUID v4 required",
      });
    }
    expect(await prisma.idempotencyKey.count()).toBe(0);
    expect(await prisma.rateLimitEntry.count()).toBe(0);
  });
});

describe("route POST /api/orders: idempotency end-to-end", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-idemp");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  function checkoutRequest(key: string, body: Record<string, unknown>) {
    return new NextRequest("http://localhost/api/orders", {
      method: "POST",
      headers: {
        "Idempotency-Key": key,
        "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
        "Accept-Language": "id-ID",
      },
      body: JSON.stringify(body),
    });
  }

  it("key baru → 201 + COMPLETED; kirim ulang → 200 order yang sama (cart sudah kosong)", async () => {
    const { user } = await seedProduct({ price: 150000, stock: 10, quantity: 2 });
    vi.mocked(auth).mockResolvedValue({
      user: { id: user.id, email: "a@b.c" },
    } as never);

    const body = { ...buildAddressInput(), paymentMethod: "midtrans" };
    const key = crypto.randomUUID();
    const first = await ordersPost(checkoutRequest(key, body));
    expect(first.status).toBe(201);
    const created = await first.json();
    expect(created.subtotal).toBe(300000);

    const row = await prisma.idempotencyKey.findUniqueOrThrow({ where: { key } });
    expect(row.status).toBe("COMPLETED");
    expect(row.orderId).toBe(created.id);

    const second = await ordersPost(checkoutRequest(key, body));
    expect(second.status).toBe(200);
    expect((await second.json()).id).toBe(created.id);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(1);
  });

  it("bucket checkout 30/menit penuh → 429 (bukan 400/500)", async () => {
    const { user } = await seedProduct({ quantity: 1 });
    vi.mocked(auth).mockResolvedValue({
      user: { id: user.id, email: "a@b.c" },
    } as never);

    await prisma.rateLimitEntry.create({
      data: {
        key: `checkout:no-ip:${user.id}`,
        count: 30,
        resetAt: new Date(Date.now() + 60_000),
      },
    });

    const res = await ordersPost(
      checkoutRequest(crypto.randomUUID(), buildAddressInput()),
    );
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({
      error: "Terlalu banyak percobaan checkout. Coba lagi sebentar.",
    });
  });
});
