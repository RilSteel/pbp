import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { getUserAddresses } from "@/lib/address-service";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { POST } from "@/app/api/profile/addresses/route";
import { DELETE, PATCH } from "@/app/api/profile/addresses/[id]/route";
import { PATCH as PATCH_DEFAULT } from "@/app/api/profile/addresses/[id]/default/route";
import { resetDb, unique } from "../helpers/db";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));

const mockAuth = vi.mocked(auth);

function addressRequest(label: string, destinationId?: string) {
  return new NextRequest("http://localhost/api/profile/addresses", {
    method: "POST",
    headers: { host: "localhost", "content-type": "application/json" },
    body: JSON.stringify({
      label,
      recipientName: " Penerima Test ",
      recipientPhone: " 081234567890 ",
      detailAddress: " Jalan Melati Nomor 10 ",
      provinceName: " Jawa Barat ",
      cityName: " Bandung ",
      districtName: " Cicendo ",
      postalCode: " 40171 ",
      ...(destinationId === undefined ? {} : { destinationId }),
    }),
  });
}

function patchRequest(id: string, body: unknown) {
  return new NextRequest(`http://localhost/api/profile/addresses/${id}`, {
    method: "PATCH",
    headers: { host: "localhost", "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function patchAddress(id: string, body: unknown) {
  return PATCH(patchRequest(id, body), { params: Promise.resolve({ id }) });
}

function deleteAddress(id: string, body?: string) {
  const request = new NextRequest(`http://localhost/api/profile/addresses/${id}`, {
    method: "DELETE",
    headers: { host: "localhost" },
    ...(body === undefined ? {} : { body }),
  });
  return DELETE(request, { params: Promise.resolve({ id }) });
}

function setDefaultAddress(id: string, body: unknown) {
  const request = new NextRequest(`http://localhost/api/profile/addresses/${id}/default`, {
    method: "PATCH",
    headers: { host: "localhost", "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return PATCH_DEFAULT(request, { params: Promise.resolve({ id }) });
}

async function createOwner() {
  const owner = await prisma.user.create({
    data: { email: `${unique("owner")}@test.dev`, name: "Owner" },
  });
  mockAuth.mockResolvedValue({ user: { id: owner.id } } as never);
  return owner;
}

function expectPrivate(response: Response) {
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
}

async function postPairBehindOwnerLock(userId: string, labels: [string, string]) {
  let signalLocked!: () => void;
  let releaseLock!: () => void;
  const locked = new Promise<void>((resolve) => { signalLocked = resolve; });
  const released = new Promise<void>((resolve) => { releaseLock = resolve; });
  const holder = prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE`;
    signalLocked();
    await released;
  }, { timeout: 15_000 });

  await locked;
  const pending = labels.map((label) => POST(addressRequest(label)));
  let simultaneousWaiters = 0;
  try {
    for (let attempt = 0; attempt < 40; attempt++) {
      const rows = await prisma.$queryRaw<Array<{ count: number }>>`
        SELECT count(*)::int AS count FROM pg_stat_activity
        WHERE datname = current_database()
          AND wait_event_type = 'Lock'
          AND query LIKE '%"users"%FOR UPDATE%'
      `;
      simultaneousWaiters = Math.max(simultaneousWaiters, rows[0]?.count ?? 0);
      if (simultaneousWaiters >= 2) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  } finally {
    releaseLock();
    await holder;
  }

  const responses = await Promise.all(pending);
  return { responses, simultaneousWaiters };
}

async function runPairBehindOwnerLock(
  userId: string,
  start: () => [Promise<Response>, Promise<Response>]
) {
  let signalLocked!: () => void;
  let releaseLock!: () => void;
  const locked = new Promise<void>((resolve) => { signalLocked = resolve; });
  const released = new Promise<void>((resolve) => { releaseLock = resolve; });
  const holder = prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE`;
    signalLocked();
    await released;
  }, { timeout: 15_000 });

  await locked;
  const pending = start();
  let simultaneousWaiters = 0;
  try {
    for (let attempt = 0; attempt < 40; attempt++) {
      const rows = await prisma.$queryRaw<Array<{ count: number }>>`
        SELECT count(*)::int AS count FROM pg_stat_activity
        WHERE datname = current_database()
          AND wait_event_type = 'Lock'
          AND query LIKE '%"users"%FOR UPDATE%'
      `;
      simultaneousWaiters = Math.max(simultaneousWaiters, rows[0]?.count ?? 0);
      if (simultaneousWaiters >= 2) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  } finally {
    releaseLock();
    await holder;
  }

  return { responses: await Promise.all(pending), simultaneousWaiters };
}

function addressData(userId: string, id: string, createdAt: Date, isDefault = false) {
  return {
    id,
    userId,
    label: id,
    recipientName: "Penerima Test",
    recipientPhone: "081234567890",
    detailAddress: "Jalan Melati Nomor 10",
    destinationId: null,
    provinceCity: "Jawa Barat, Bandung",
    provinceName: "Jawa Barat",
    cityName: "Bandung",
    districtName: "Cicendo",
    postalCode: "40171",
    isDefault,
    createdAt,
    updatedAt: new Date("2026-10-03T02:00:00.000Z"),
  };
}

describe("getUserAddresses dengan PostgreSQL test", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("membatasi user dan mendahulukan default sebelum urutan waktu", async () => {
    const owner = await prisma.user.create({
      data: { email: `${unique("owner")}@test.dev`, name: "Owner" },
    });
    const other = await prisma.user.create({
      data: { email: `${unique("other")}@test.dev`, name: "Other" },
    });
    const empty = await prisma.user.create({
      data: { email: `${unique("empty")}@test.dev`, name: "Empty" },
    });

    await prisma.address.createMany({
      data: [
        addressData(owner.id, "addr-newer", new Date("2026-10-02T00:00:00.000Z")),
        addressData(other.id, "addr-other", new Date("2026-09-30T00:00:00.000Z")),
        addressData(owner.id, "addr-default", new Date("2026-10-03T00:00:00.000Z"), true),
        addressData(owner.id, "addr-old", new Date("2026-10-01T00:00:00.000Z")),
      ],
    });

    const addresses = await getUserAddresses(owner.id);

    expect(addresses.map((address) => address.id)).toEqual([
      "addr-default", "addr-old", "addr-newer",
    ]);
    expect(addresses).toHaveLength(3);
    expect(await getUserAddresses(empty.id)).toEqual([]);
    expect(addresses[0].createdAt).toBe("2026-10-03T00:00:00.000Z");
    expect(addresses[0].updatedAt).toBe("2026-10-03T02:00:00.000Z");
    expect(addresses[0].destinationId).toBeNull();
    for (const address of addresses) {
      expect(Object.keys(address).sort()).toEqual([
        "id", "label", "recipientName", "recipientPhone", "detailAddress",
        "destinationId", "provinceCity", "provinceName", "cityName",
        "districtName", "postalCode", "isDefault", "createdAt", "updatedAt",
      ].sort());
      expect(address).not.toHaveProperty("userId");
    }
  });

  it("memecah timestamp yang sama berdasarkan id, bukan urutan insert", async () => {
    const user = await prisma.user.create({
      data: { email: `${unique("tie")}@test.dev`, name: "Tie" },
    });
    const createdAt = new Date("2026-10-02T00:00:00.000Z");
    await prisma.address.createMany({
      data: [
        addressData(user.id, "addr-z", createdAt),
        addressData(user.id, "addr-a", createdAt),
      ],
    });

    expect((await getUserAddresses(user.id)).map((address) => address.id)).toEqual([
      "addr-a", "addr-z",
    ]);
  });

  it("resetDb membersihkan addresses lewat CASCADE users", async () => {
    const user = await prisma.user.create({
      data: { email: `${unique("cascade")}@test.dev`, name: "Cascade" },
    });
    await prisma.address.create({
      data: addressData(user.id, "addr-cascade", new Date("2026-10-01T00:00:00.000Z")),
    });
    expect(await prisma.address.count()).toBe(1);

    await resetDb();

    expect(await prisma.address.count()).toBe(0);
  });
});

describe("POST /api/profile/addresses dengan PostgreSQL test", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await resetDb();
  });

  it("membuat alamat pertama default, membentuk provinceCity, dan mengirim DTO GET", async () => {
    const owner = await createOwner();

    const response = await POST(addressRequest(" Rumah "));
    const body = await response.json();
    const saved = await prisma.address.findMany({ where: { userId: owner.id } });

    expect(response.status).toBe(201);
    expectPrivate(response);
    expect(saved).toHaveLength(1);
    expect(saved[0].isDefault).toBe(true);
    expect(saved[0].destinationId).toBeNull();
    expect(saved[0].provinceCity).toBe("Bandung, Jawa Barat");
    expect(saved[0].label).toBe("Rumah");
    expect(body.addresses).toEqual(await getUserAddresses(owner.id));
    expect(body.addresses[0]).not.toHaveProperty("userId");
    expect(body.addresses[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("membuat kedua dan ketiga nondefault; keempat 409 tanpa perubahan", async () => {
    const owner = await createOwner();
    for (const label of ["Rumah", "Kantor", "Apartemen"]) {
      const response = await POST(addressRequest(label, "12345"));
      expect(response.status).toBe(201);
      expectPrivate(response);
    }
    const before = await prisma.address.findMany({ where: { userId: owner.id }, orderBy: { createdAt: "asc" } });

    const response = await POST(addressRequest("Alamat keempat"));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Maksimal 3 alamat per pengguna." });
    expectPrivate(response);
    expect(await prisma.address.findMany({ where: { userId: owner.id }, orderBy: { createdAt: "asc" } })).toEqual(before);
    expect(before).toHaveLength(3);
    expect(before.filter((address) => address.isDefault)).toHaveLength(1);
    expect(before.find((address) => address.isDefault)?.label).toBe("Rumah");
    expect(revalidateCatalog).toHaveBeenCalledTimes(3);
  });

  it("dua POST pertama overlap pada lock DB, berakhir dengan satu default", async () => {
    const owner = await createOwner();

    const { responses, simultaneousWaiters } = await postPairBehindOwnerLock(owner.id, ["Rumah", "Kantor"]);
    const saved = await prisma.address.findMany({ where: { userId: owner.id } });

    expect(simultaneousWaiters).toBeGreaterThanOrEqual(2);
    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    expect(saved).toHaveLength(2);
    expect(saved.filter((address) => address.isDefault)).toHaveLength(1);
    expect(revalidateCatalog).toHaveBeenCalledTimes(2);
  });

  it("dua POST saat count=2 overlap; hanya satu berhasil dan limit tetap tiga", async () => {
    const owner = await createOwner();
    expect((await POST(addressRequest("Rumah"))).status).toBe(201);
    expect((await POST(addressRequest("Kantor"))).status).toBe(201);
    vi.mocked(revalidateCatalog).mockClear();

    const { responses, simultaneousWaiters } = await postPairBehindOwnerLock(owner.id, ["Alamat A", "Alamat B"]);
    const saved = await prisma.address.findMany({ where: { userId: owner.id } });

    expect(simultaneousWaiters).toBeGreaterThanOrEqual(2);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    for (const response of responses) expectPrivate(response);
    expect(saved).toHaveLength(3);
    expect(saved.filter((address) => address.isDefault)).toHaveLength(1);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("membatasi per pengguna dan respons tidak memuat alamat pengguna lain", async () => {
    const ownerA = await createOwner();
    expect((await POST(addressRequest("A1"))).status).toBe(201);
    const ownerB = await createOwner();
    expect((await POST(addressRequest("B1"))).status).toBe(201);
    const beforeB = await prisma.address.findMany({ where: { userId: ownerB.id } });
    mockAuth.mockResolvedValue({ user: { id: ownerA.id } } as never);
    for (const label of ["A2", "A3"]) {
      const response = await POST(addressRequest(label));
      expect(response.status).toBe(201);
      expect((await response.json()).addresses.map((address: { label: string }) => address.label)).not.toContain("B1");
    }
    expect(await prisma.address.findMany({ where: { userId: ownerB.id } })).toEqual(beforeB);

    const rejected = await POST(addressRequest("A4"));
    mockAuth.mockResolvedValue({ user: { id: ownerB.id } } as never);
    const accepted = await POST(addressRequest("B2"));
    const body = await accepted.json();

    expect(rejected.status).toBe(409);
    expect(accepted.status).toBe(201);
    expect(body.addresses).toHaveLength(2);
    expect(body.addresses.map((address: { label: string }) => address.label)).toEqual(["B1", "B2"]);
    expect(await prisma.address.count({ where: { userId: ownerA.id } })).toBe(3);
    expect(await prisma.address.findMany({ where: { userId: ownerB.id } })).toContainEqual(beforeB[0]);
  });

  it("menolak id sesi yang sudah tidak punya baris users tanpa insert", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-sudah-hilang" } } as never);

    const response = await POST(addressRequest("Rumah"));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectPrivate(response);
    expect(await prisma.address.count()).toBe(0);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("rollback insert saat query daftar gagal di transaksi nyata", async () => {
    const owner = await createOwner();
    const before = await prisma.address.findMany({ where: { userId: owner.id } });
    const realTransaction = prisma.$transaction.bind(prisma);
    let insertedVisibleInsideTx = false;
    const transactionSpy = vi.spyOn(prisma, "$transaction");
    transactionSpy.mockImplementation(((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      realTransaction(async (tx) => {
        const findManySpy = vi.spyOn(tx.address, "findMany").mockImplementationOnce((async () => {
          insertedVisibleInsideTx = (await tx.address.count({ where: { userId: owner.id } })) === 1;
          throw new Error("Kegagalan query daftar setelah insert");
        }) as never);
        try {
          return await callback(tx);
        } finally {
          findManySpy.mockRestore();
        }
      })) as never);

    try {
      const response = await POST(addressRequest("Rumah"));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
      expectPrivate(response);
      expect(insertedVisibleInsideTx).toBe(true);
      expect(await prisma.address.findMany({ where: { userId: owner.id } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      transactionSpy.mockRestore();
    }
  });
});

describe("PATCH /api/profile/addresses/[id] dengan PostgreSQL test", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await resetDb();
  });

  it("mengedit default dan nondefault saat jumlah tiga tanpa mereset field lain", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({
      data: { email: `${unique("other")}@test.dev`, name: "Other" },
    });
    const early = new Date("2026-10-01T00:00:00.000Z");
    await prisma.address.createMany({ data: [
      { ...addressData(owner.id, "addr-z", early), destinationId: "111" },
      { ...addressData(owner.id, "addr-a", early), destinationId: "222" },
      { ...addressData(owner.id, "addr-default", new Date("2026-10-02T00:00:00.000Z"), true), destinationId: "333" },
      addressData(other.id, "addr-other", early, true),
    ] });
    const beforeDefault = (await prisma.address.findUnique({ where: { id: "addr-default" } }))!;
    const beforeOther = (await prisma.address.findUnique({ where: { id: "addr-a" } }))!;
    const otherOwnerBefore = (await prisma.address.findUnique({ where: { id: "addr-other" } }))!;

    const defaultResponse = await patchAddress("addr-default", { label: " Rumah Baru ", recipientName: " Nama Baru " });
    const defaultBody = await defaultResponse.json();
    const afterDefault = (await prisma.address.findUnique({ where: { id: "addr-default" } }))!;

    expect(defaultResponse.status).toBe(200);
    expectPrivate(defaultResponse);
    expect({ ...afterDefault, updatedAt: beforeDefault.updatedAt }).toEqual({
      ...beforeDefault, label: "Rumah Baru", recipientName: "Nama Baru",
    });
    expect(defaultBody.addresses).toEqual(await getUserAddresses(owner.id));
    expect(defaultBody.addresses.map((address: { id: string }) => address.id)).toEqual([
      "addr-default", "addr-a", "addr-z",
    ]);
    expect(defaultBody.addresses[0]).not.toHaveProperty("userId");
    expect(defaultBody.addresses[0].createdAt).toBe(beforeDefault.createdAt.toISOString());
    expect(defaultBody.addresses[0].updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const otherResponse = await patchAddress("addr-a", { detailAddress: " Jalan Baru Nomor 20 " });
    const afterOther = (await prisma.address.findUnique({ where: { id: "addr-a" } }))!;

    expect(otherResponse.status).toBe(200);
    expectPrivate(otherResponse);
    expect({ ...afterOther, updatedAt: beforeOther.updatedAt }).toEqual({
      ...beforeOther, detailAddress: "Jalan Baru Nomor 20",
    });
    expect((await otherResponse.json()).addresses).toEqual(await getUserAddresses(owner.id));
    expect(await prisma.address.count({ where: { userId: owner.id } })).toBe(3);
    expect(await prisma.address.count({ where: { userId: owner.id, isDefault: true } })).toBe(1);
    expect(await prisma.address.findUnique({ where: { id: "addr-other" } })).toEqual(otherOwnerBefore);
    expect(revalidateCatalog).toHaveBeenCalledTimes(2);
  });

  it("mengganti lokasi lengkap dan menghapus destinationId saat alamat menjadi manual", async () => {
    const owner = await createOwner();
    await prisma.address.create({
      data: { ...addressData(owner.id, "addr-location", new Date("2026-10-01T00:00:00.000Z"), true), destinationId: "111" },
    });
    const before = (await prisma.address.findUnique({ where: { id: "addr-location" } }))!;
    const replacement = {
      provinceName: " Jawa Timur ", cityName: " Surabaya ", districtName: " Tegalsari ",
      postalCode: " 60262 ", destinationId: " 98765 ",
    };

    const first = await patchAddress("addr-location", replacement);
    const afterFirst = (await prisma.address.findUnique({ where: { id: "addr-location" } }))!;

    expect(first.status).toBe(200);
    expectPrivate(first);
    expect(afterFirst).toMatchObject({
      id: before.id, userId: before.userId, isDefault: before.isDefault,
      createdAt: before.createdAt, label: before.label,
      recipientPhone: before.recipientPhone, detailAddress: before.detailAddress,
      provinceName: "Jawa Timur", cityName: "Surabaya", districtName: "Tegalsari",
      postalCode: "60262", destinationId: "98765", provinceCity: "Surabaya, Jawa Timur",
    });
    expect((await first.json()).addresses).toEqual(await getUserAddresses(owner.id));

    const second = await patchAddress("addr-location", {
      provinceName: " Bali ", cityName: " Denpasar ", districtName: " Denpasar Barat ",
      postalCode: " 80119 ", destinationId: null,
    });
    const afterSecond = (await prisma.address.findUnique({ where: { id: "addr-location" } }))!;

    expect(second.status).toBe(200);
    expectPrivate(second);
    expect(afterSecond).toMatchObject({
      id: before.id, userId: before.userId, isDefault: before.isDefault,
      createdAt: before.createdAt, label: before.label,
      recipientName: before.recipientName, recipientPhone: before.recipientPhone,
      detailAddress: before.detailAddress, provinceName: "Bali", cityName: "Denpasar",
      districtName: "Denpasar Barat", postalCode: "80119", destinationId: null,
      provinceCity: "Denpasar, Bali",
    });
    expect((await second.json()).addresses).toEqual(await getUserAddresses(owner.id));
    expect(revalidateCatalog).toHaveBeenCalledTimes(2);
  });

  it("menolak lokasi parsial dan mass assignment tanpa perubahan DB", async () => {
    const owner = await createOwner();
    await prisma.address.create({ data: addressData(owner.id, "addr-guard", new Date("2026-10-01T00:00:00.000Z"), true) });
    const before = (await prisma.address.findUnique({ where: { id: "addr-guard" } }))!;

    for (const body of [
      { label: "Palsu", provinceName: "Bali" },
      { label: "Palsu", destinationId: null },
      { label: "Palsu", userId: "pengguna-lain" },
      { label: "Palsu", isDefault: false },
      { label: "Palsu", provinceCity: "Palsu" },
    ]) {
      const response = await patchAddress("addr-guard", body);
      expect(response.status).toBe(400);
      expectPrivate(response);
      expect(await prisma.address.findUnique({ where: { id: "addr-guard" } })).toEqual(before);
    }
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menyamakan alamat asing dan id tidak ada sebagai 404 tanpa membocorkan data", async () => {
    const ownerA = await createOwner();
    const ownerB = await prisma.user.create({ data: { email: `${unique("other")}@test.dev`, name: "Other" } });
    await prisma.address.createMany({ data: [
      addressData(ownerA.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(ownerB.id, "addr-b", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    for (const id of ["addr-b", "id-tidak-ada"]) {
      const response = await patchAddress(id, { label: "Diubah" });
      const body = await response.json();
      expect(response.status).toBe(404);
      expect(body).toEqual({ error: "Alamat tidak ditemukan." });
      expect(JSON.stringify(body)).not.toContain("addr-b");
      expectPrivate(response);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    }
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak sesi yang pemiliknya sudah hilang tanpa write", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-sudah-hilang" } } as never);

    const response = await patchAddress("addr-tidak-ada", { label: "Rumah" });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectPrivate(response);
    expect(await prisma.address.count()).toBe(0);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("rollback UPDATE ketika query daftar gagal setelah perubahan terlihat di transaksi", async () => {
    const owner = await createOwner();
    await prisma.address.create({ data: addressData(owner.id, "addr-rollback", new Date("2026-10-01T00:00:00.000Z"), true) });
    const before = (await prisma.address.findUnique({ where: { id: "addr-rollback" } }))!;
    const realTransaction = prisma.$transaction.bind(prisma);
    let changedInsideTx = false;
    const transactionSpy = vi.spyOn(prisma, "$transaction");
    transactionSpy.mockImplementation(((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      realTransaction(async (tx) => {
        const listSpy = vi.spyOn(tx.address, "findMany").mockImplementationOnce((async () => {
          const visible = await tx.address.findFirst({ where: { id: "addr-rollback", userId: owner.id } });
          changedInsideTx = visible?.label === "Baru";
          throw new Error("Query daftar gagal setelah UPDATE");
        }) as never);
        try {
          return await callback(tx);
        } finally {
          listSpy.mockRestore();
        }
      })) as never);

    try {
      const response = await patchAddress("addr-rollback", { label: " Baru " });

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
      expectPrivate(response);
      expect(changedInsideTx).toBe(true);
      expect(await prisma.address.findUnique({ where: { id: "addr-rollback" } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      transactionSpy.mockRestore();
    }
  });

  it("menunggu lock baris users sebelum mengubah alamat", async () => {
    const owner = await createOwner();
    await prisma.address.create({ data: addressData(owner.id, "addr-lock", new Date("2026-10-01T00:00:00.000Z"), true) });
    const before = (await prisma.address.findUnique({ where: { id: "addr-lock" } }))!;
    let signalLocked!: () => void;
    let releaseLock!: () => void;
    const locked = new Promise<void>((resolve) => { signalLocked = resolve; });
    const released = new Promise<void>((resolve) => { releaseLock = resolve; });
    const holder = prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${owner.id} FOR UPDATE`;
      signalLocked();
      await released;
    }, { timeout: 15_000 });

    await locked;
    const pending = patchAddress("addr-lock", { label: " Setelah Lock " });
    let lockWaiters = 0;
    try {
      for (let attempt = 0; attempt < 40; attempt++) {
        const rows = await prisma.$queryRaw<Array<{ count: number }>>`
          SELECT count(*)::int AS count FROM pg_stat_activity
          WHERE datname = current_database()
            AND wait_event_type = 'Lock'
            AND query LIKE '%"users"%FOR UPDATE%'
        `;
        lockWaiters = Math.max(lockWaiters, rows[0]?.count ?? 0);
        if (lockWaiters >= 1) break;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      expect(lockWaiters).toBeGreaterThanOrEqual(1);
      expect(await prisma.address.findUnique({ where: { id: "addr-lock" } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      releaseLock();
      await holder;
    }

    const response = await pending;
    expect(response.status).toBe(200);
    expectPrivate(response);
    expect((await prisma.address.findUnique({ where: { id: "addr-lock" } }))?.label).toBe("Setelah Lock");
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });
});

describe("PATCH /api/profile/addresses/[id]/default dengan PostgreSQL test", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await resetDb();
  });

  it("memindahkan default A ke B, menjaga field lain dan urutan DTO GET", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev`, name: "Other" } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
      addressData(owner.id, "addr-c", new Date("2026-10-03T00:00:00.000Z")),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    const response = await setDefaultAddress("addr-b", {});
    const body = await response.json();
    const after = await prisma.address.findMany({ orderBy: { id: "asc" } });
    const oldDefault = after.find((address) => address.id === "addr-a")!;
    const newDefault = after.find((address) => address.id === "addr-b")!;

    expect(response.status).toBe(200);
    expectPrivate(response);
    expect(after).toHaveLength(4);
    expect(after.filter((address) => address.userId === owner.id && address.isDefault)).toHaveLength(1);
    expect(oldDefault).toEqual({ ...before.find((address) => address.id === "addr-a"), isDefault: false, updatedAt: oldDefault.updatedAt });
    expect(newDefault).toEqual({ ...before.find((address) => address.id === "addr-b"), isDefault: true, updatedAt: newDefault.updatedAt });
    expect(oldDefault.updatedAt).not.toEqual(before.find((address) => address.id === "addr-a")?.updatedAt);
    expect(newDefault.updatedAt).not.toEqual(before.find((address) => address.id === "addr-b")?.updatedAt);
    expect(after.find((address) => address.id === "addr-c")).toEqual(before.find((address) => address.id === "addr-c"));
    expect(after.find((address) => address.id === "addr-other")).toEqual(before.find((address) => address.id === "addr-other"));
    expect(body).toEqual({ addresses: await getUserAddresses(owner.id) });
    expect(body.addresses.map((address: { id: string }) => address.id)).toEqual(["addr-b", "addr-a", "addr-c"]);
    for (const address of body.addresses) {
      expect(address).not.toHaveProperty("userId");
      expect(address.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(address.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("memilih default yang sama tidak menulis baris termasuk updatedAt", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    const response = await setDefaultAddress("addr-a", "{ \n }");

    expect(response.status).toBe(200);
    expectPrivate(response);
    expect(await response.json()).toEqual({ addresses: await getUserAddresses(owner.id) });
    expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menyamakan alamat asing dan id tidak ada sebagai 404 tanpa mengubah kedua pengguna", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev`, name: "Other" } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    for (const id of ["addr-other", "id-tidak-ada"]) {
      const response = await setDefaultAddress(id, {});
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "Alamat tidak ditemukan." });
      expectPrivate(response);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    }
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak user sesi yang hilang dan body invalid sebelum ada write", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    for (const body of [undefined, "{rusak", null, [], "42", { isDefault: true }, { userId: "other" }, { id: "addr-a" }]) {
      const response = await setDefaultAddress("addr-b", body);
      expect(response.status).toBe(400);
      expectPrivate(response);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    }

    mockAuth.mockResolvedValue({ user: { id: "user-sudah-hilang" } } as never);
    const response = await setDefaultAddress("addr-b", {});
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectPrivate(response);
    expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("dua pilihan default berbeda menunggu lock PostgreSQL dan berakhir serial", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
      addressData(owner.id, "addr-c", new Date("2026-10-03T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ where: { userId: owner.id } });
    let signalLocked!: () => void;
    let releaseLock!: () => void;
    const locked = new Promise<void>((resolve) => { signalLocked = resolve; });
    const released = new Promise<void>((resolve) => { releaseLock = resolve; });
    const holder = prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${owner.id} FOR UPDATE`;
      signalLocked();
      await released;
    }, { timeout: 15_000 });

    await locked;
    const pending = [
      { id: "addr-b", promise: setDefaultAddress("addr-b", {}) },
      { id: "addr-c", promise: setDefaultAddress("addr-c", {}) },
    ];
    let simultaneousWaiters = 0;
    try {
      for (let attempt = 0; attempt < 40; attempt++) {
        const rows = await prisma.$queryRaw<Array<{ count: number }>>`
          SELECT count(*)::int AS count FROM pg_stat_activity
          WHERE datname = current_database()
            AND wait_event_type = 'Lock'
            AND query LIKE '%"users"%FOR UPDATE%'
        `;
        simultaneousWaiters = Math.max(simultaneousWaiters, rows[0]?.count ?? 0);
        if (simultaneousWaiters >= 2) break;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    } finally {
      releaseLock();
      await holder;
    }

    const replies = await Promise.all(pending.map(async ({ id, promise }) => {
      const response = await promise;
      const body = await response.json() as {
        addresses: Array<{ id: string; isDefault: boolean; updatedAt: string }>;
      };
      return { id, response, body };
    }));
    const saved = await prisma.address.findMany({ where: { userId: owner.id } });
    expect(simultaneousWaiters).toBeGreaterThanOrEqual(2);
    expect(replies.map(({ response }) => response.status)).toEqual([200, 200]);
    for (const { response } of replies) expectPrivate(response);
    expect(saved).toHaveLength(3);
    expect(saved.filter((address) => address.isDefault)).toHaveLength(1);

    const serialOrders = [["addr-b", "addr-c"], ["addr-c", "addr-b"]] as const;
    const matchesSerialOrder = serialOrders.some(([first, last]) => {
      const firstBody = replies.find((reply) => reply.id === first)?.body;
      const lastBody = replies.find((reply) => reply.id === last)?.body;
      const originalLast = before.find((address) => address.id === last);
      const originalFirst = before.find((address) => address.id === first);
      return saved.find((address) => address.isDefault)?.id === last
        && firstBody?.addresses.filter((address) => address.isDefault).map((address) => address.id).join() === first
        && lastBody?.addresses.filter((address) => address.isDefault).map((address) => address.id).join() === last
        && firstBody?.addresses.find((address) => address.id === last)?.updatedAt === originalLast?.updatedAt.toISOString()
        && lastBody?.addresses.find((address) => address.id === first)?.updatedAt !== originalFirst?.updatedAt.toISOString();
    });
    expect(matchesSerialOrder).toBe(true);
    expect(revalidateCatalog).toHaveBeenCalledTimes(2);
  });

  it("rollback seluruh baris saat set target gagal setelah unset terlihat dalam transaksi", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });
    const realTransaction = prisma.$transaction.bind(prisma);
    let unsetVisibleInsideTx = false;
    const transactionSpy = vi.spyOn(prisma, "$transaction");
    transactionSpy.mockImplementation(((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      realTransaction(async (tx) => {
        const realUpdateMany = tx.address.updateMany.bind(tx.address);
        let updateCalls = 0;
        const updateSpy = vi.spyOn(tx.address, "updateMany").mockImplementation((async (args: never) => {
          updateCalls++;
          if (updateCalls === 2) {
            const visible = await tx.address.findMany({ where: { userId: owner.id } });
            unsetVisibleInsideTx = visible.length === 2 && visible.every((address) => !address.isDefault);
            throw new Error("Gagal set target setelah unset");
          }
          return realUpdateMany(args);
        }) as never);
        try {
          return await callback(tx);
        } finally {
          updateSpy.mockRestore();
        }
      })) as never);

    try {
      const response = await setDefaultAddress("addr-b", {});
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
      expectPrivate(response);
      expect(unsetVisibleInsideTx).toBe(true);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      transactionSpy.mockRestore();
    }
  });

  it("rollback bila query daftar gagal setelah kedua default sudah berganti dalam transaksi", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });
    const realTransaction = prisma.$transaction.bind(prisma);
    let changedVisibleInsideTx = false;
    const transactionSpy = vi.spyOn(prisma, "$transaction");
    transactionSpy.mockImplementation(((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      realTransaction(async (tx) => {
        const listSpy = vi.spyOn(tx.address, "findMany").mockImplementationOnce((async () => {
          const visible = await tx.address.findMany({ where: { userId: owner.id } });
          changedVisibleInsideTx = visible.length === 2
            && visible.find((address) => address.id === "addr-a")?.isDefault === false
            && visible.find((address) => address.id === "addr-b")?.isDefault === true;
          throw new Error("Query daftar gagal setelah pergantian");
        }) as never);
        try {
          return await callback(tx);
        } finally {
          listSpy.mockRestore();
        }
      })) as never);

    try {
      const response = await setDefaultAddress("addr-b", {});
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
      expectPrivate(response);
      expect(changedVisibleInsideTx).toBe(true);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      transactionSpy.mockRestore();
    }
  });
});

describe("DELETE /api/profile/addresses/[id] dengan PostgreSQL test", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await resetDb();
  });

  it("menghapus nondefault tanpa mengubah default, timestamp sisa, atau alamat pengguna lain", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev` } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
      addressData(owner.id, "addr-c", new Date("2026-10-03T00:00:00.000Z")),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    const response = await deleteAddress("addr-b");
    const body = await response.json() as { addresses: Array<{ id: string; isDefault: boolean }> };
    const saved = await prisma.address.findMany({ orderBy: { id: "asc" } });

    expect(response.status).toBe(200);
    expectPrivate(response);
    expect(saved).toEqual(before.filter((address) => address.id !== "addr-b"));
    expect(body.addresses.map((address) => [address.id, address.isDefault])).toEqual([
      ["addr-a", true], ["addr-c", false],
    ]);
    expect(JSON.stringify(body)).not.toContain(other.id);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("menghapus default dan mempromosikan alamat tertua di transaksi yang sama", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-c", new Date("2026-10-03T00:00:00.000Z")),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    const response = await deleteAddress("addr-a");
    const body = await response.json() as { addresses: Array<{ id: string; isDefault: boolean; updatedAt: string }> };
    const saved = await prisma.address.findMany({ orderBy: { id: "asc" } });

    expect(response.status).toBe(200);
    expectPrivate(response);
    expect(body.addresses.map((address) => [address.id, address.isDefault])).toEqual([
      ["addr-b", true], ["addr-c", false],
    ]);
    expect(saved.filter((address) => address.isDefault).map((address) => address.id)).toEqual(["addr-b"]);
    expect(saved.find((address) => address.id === "addr-c")).toEqual(before.find((address) => address.id === "addr-c"));
    expect(body.addresses[0].updatedAt).toBe(saved.find((address) => address.id === "addr-b")?.updatedAt.toISOString());
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("memecah seri createdAt pengganti berdasarkan id ASC", async () => {
    const owner = await createOwner();
    const tie = new Date("2026-10-02T00:00:00.000Z");
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-c", tie),
      addressData(owner.id, "addr-b", tie),
    ] });

    const response = await deleteAddress("addr-a");
    const body = await response.json() as { addresses: Array<{ id: string; isDefault: boolean }> };

    expect(response.status).toBe(200);
    expectPrivate(response);
    expect(body.addresses.map((address) => [address.id, address.isDefault])).toEqual([
      ["addr-b", true], ["addr-c", false],
    ]);
    expect((await prisma.address.findMany({ where: { userId: owner.id, isDefault: true } })).map((a) => a.id)).toEqual(["addr-b"]);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("menghapus alamat terakhir menjadi daftar kosong dan pengulangan menghasilkan 404", async () => {
    const owner = await createOwner();
    await prisma.address.create({ data: addressData(owner.id, "addr-last", new Date("2026-10-01T00:00:00.000Z"), true) });

    const first = await deleteAddress("addr-last");
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ addresses: [] });
    expectPrivate(first);
    expect(await prisma.address.count({ where: { userId: owner.id } })).toBe(0);

    const repeat = await deleteAddress("addr-last");
    expect(repeat.status).toBe(404);
    expect(await repeat.json()).toEqual({ error: "Alamat tidak ditemukan." });
    expectPrivate(repeat);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("menyamakan id asing dan tidak ada sebagai 404 tanpa mengubah kedua pengguna", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev` } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    for (const id of ["addr-other", "tidak-ada"]) {
      const response = await deleteAddress(id);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "Alamat tidak ditemukan." });
      expectPrivate(response);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    }
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak owner hilang dan setiap body nonkosong sebelum menyentuh state pengguna lain", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev` } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });

    for (const body of ["{}", "null", " ", "42", "{rusak"]) {
      const response = await deleteAddress("addr-a", body);
      expect(response.status).toBe(400);
      expectPrivate(response);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    }

    mockAuth.mockResolvedValue({ user: { id: "user-sudah-hilang" } } as never);
    const response = await deleteAddress("addr-a");
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectPrivate(response);
    expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("rollback saat penggantian gagal setelah DELETE terlihat di transaksi", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });
    const realTransaction = prisma.$transaction.bind(prisma);
    let deletionVisibleInsideTx = false;
    const transactionSpy = vi.spyOn(prisma, "$transaction");
    transactionSpy.mockImplementation(((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      realTransaction(async (tx) => {
        const realFindFirst = tx.address.findFirst.bind(tx.address);
        let findCalls = 0;
        const findSpy = vi.spyOn(tx.address, "findFirst").mockImplementation((async (args: never) => {
          findCalls++;
          if (findCalls === 2) {
            const visible = await tx.address.findMany({ where: { userId: owner.id } });
            deletionVisibleInsideTx = visible.length === 1 && visible[0].id === "addr-b" && !visible[0].isDefault;
            throw new Error("Pengganti gagal setelah delete");
          }
          return realFindFirst(args);
        }) as never);
        try {
          return await callback(tx);
        } finally {
          findSpy.mockRestore();
        }
      })) as never);

    try {
      const response = await deleteAddress("addr-a");
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
      expectPrivate(response);
      expect(deletionVisibleInsideTx).toBe(true);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      transactionSpy.mockRestore();
    }
  });

  it("rollback bila query daftar gagal setelah delete dan promosi terlihat di transaksi", async () => {
    const owner = await createOwner();
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
    ] });
    const before = await prisma.address.findMany({ orderBy: { id: "asc" } });
    const realTransaction = prisma.$transaction.bind(prisma);
    let promotionVisibleInsideTx = false;
    const transactionSpy = vi.spyOn(prisma, "$transaction");
    transactionSpy.mockImplementation(((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      realTransaction(async (tx) => {
        const listSpy = vi.spyOn(tx.address, "findMany").mockImplementationOnce((async () => {
          const visible = await tx.address.findFirst({ where: { id: "addr-b", userId: owner.id } });
          promotionVisibleInsideTx = await tx.address.count({ where: { userId: owner.id } }) === 1
            && visible?.isDefault === true;
          throw new Error("Query daftar gagal setelah promosi");
        }) as never);
        try {
          return await callback(tx);
        } finally {
          listSpy.mockRestore();
        }
      })) as never);

    try {
      const response = await deleteAddress("addr-a");
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
      expectPrivate(response);
      expect(promotionVisibleInsideTx).toBe(true);
      expect(await prisma.address.findMany({ orderBy: { id: "asc" } })).toEqual(before);
      expect(revalidateCatalog).not.toHaveBeenCalled();
    } finally {
      transactionSpy.mockRestore();
    }
  });

  it("DELETE default dan set-default target sama sama-sama menunggu lock dan menghasilkan satu default", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev` } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-a", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(owner.id, "addr-b", new Date("2026-10-02T00:00:00.000Z")),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const otherBefore = await prisma.address.findUniqueOrThrow({ where: { id: "addr-other" } });

    const { responses: [deleted, selected], simultaneousWaiters } = await runPairBehindOwnerLock(
      owner.id,
      () => [deleteAddress("addr-a"), setDefaultAddress("addr-a", {})]
    );
    const deleteBody = await deleted.json() as { addresses: Array<{ id: string; isDefault: boolean }> };
    const selectBody = await selected.json() as { addresses?: Array<{ id: string; isDefault: boolean }>; error?: string };
    const saved = await prisma.address.findMany({ where: { userId: owner.id }, orderBy: { id: "asc" } });

    expect(simultaneousWaiters).toBeGreaterThanOrEqual(2);
    expect(deleted.status).toBe(200);
    expect([200, 404]).toContain(selected.status);
    expectPrivate(deleted);
    expectPrivate(selected);
    expect(deleteBody.addresses.map((a) => [a.id, a.isDefault])).toEqual([["addr-b", true]]);
    if (selected.status === 200) {
      expect(selectBody.addresses?.map((a) => [a.id, a.isDefault])).toEqual([
        ["addr-a", true], ["addr-b", false],
      ]);
    } else {
      expect(selectBody).toEqual({ error: "Alamat tidak ditemukan." });
    }
    expect(saved.map((a) => [a.id, a.isDefault])).toEqual([["addr-b", true]]);
    expect(await prisma.address.findUniqueOrThrow({ where: { id: "addr-other" } })).toEqual(otherBefore);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("DELETE alamat terakhir dan POST baru serial; snapshot respons sesuai urutan lock", async () => {
    const owner = await createOwner();
    const other = await prisma.user.create({ data: { email: `${unique("other")}@test.dev` } });
    await prisma.address.createMany({ data: [
      addressData(owner.id, "addr-last", new Date("2026-10-01T00:00:00.000Z"), true),
      addressData(other.id, "addr-other", new Date("2026-10-01T00:00:00.000Z"), true),
    ] });
    const otherBefore = await prisma.address.findUniqueOrThrow({ where: { id: "addr-other" } });

    const { responses: [deleted, created], simultaneousWaiters } = await runPairBehindOwnerLock(
      owner.id,
      () => [deleteAddress("addr-last"), POST(addressRequest("Baru"))]
    );
    const deleteBody = await deleted.json() as { addresses: Array<{ id: string; isDefault: boolean }> };
    const postBody = await created.json() as { addresses: Array<{ id: string; label: string; isDefault: boolean }> };
    const saved = await prisma.address.findMany({ where: { userId: owner.id } });

    expect(simultaneousWaiters).toBeGreaterThanOrEqual(2);
    expect([deleted.status, created.status]).toEqual([200, 201]);
    expectPrivate(deleted);
    expectPrivate(created);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ label: "Baru", isDefault: true });
    expect(await prisma.address.findUniqueOrThrow({ where: { id: "addr-other" } })).toEqual(otherBefore);
    const deleteFirst = deleteBody.addresses.length === 0;
    if (deleteFirst) {
      expect(postBody.addresses.map((a) => [a.id, a.isDefault])).toEqual([[saved[0].id, true]]);
    } else {
      expect(postBody.addresses.map((a) => [a.id, a.isDefault])).toEqual([
        ["addr-last", true], [saved[0].id, false],
      ]);
      expect(deleteBody.addresses.map((a) => [a.id, a.isDefault])).toEqual([[saved[0].id, true]]);
    }
    expect(revalidateCatalog).toHaveBeenCalledTimes(2);
  });
});
