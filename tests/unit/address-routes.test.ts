import { beforeEach, describe, expect, it, vi } from "vitest";

const { logError } = vi.hoisted(() => ({ logError: vi.fn() }));

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/address-service", () => ({
  AddressBusinessError: class AddressBusinessError extends Error {
    constructor(message: string, readonly status: 401 | 404 | 409) {
      super(message);
    }
  },
  getUserAddresses: vi.fn(),
  createUserAddress: vi.fn(),
  updateUserAddress: vi.fn(),
  setDefaultUserAddress: vi.fn(),
  deleteUserAddress: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ error: logError, warn: vi.fn() }) }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));

import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { AddressBusinessError, createUserAddress, deleteUserAddress, getUserAddresses, setDefaultUserAddress, updateUserAddress } from "@/lib/address-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { GET, POST } from "@/app/api/profile/addresses/route";
import { DELETE, PATCH } from "@/app/api/profile/addresses/[id]/route";
import { PATCH as PATCH_DEFAULT } from "@/app/api/profile/addresses/[id]/default/route";

const mockAuth = vi.mocked(auth);
const mockGetUserAddresses = vi.mocked(getUserAddresses);
const mockCreateUserAddress = vi.mocked(createUserAddress);
const mockUpdateUserAddress = vi.mocked(updateUserAddress);
const mockSetDefaultUserAddress = vi.mocked(setDefaultUserAddress);
const mockDeleteUserAddress = vi.mocked(deleteUserAddress);

const validAddress = {
  label: " Rumah ",
  recipientName: " Penerima Test ",
  recipientPhone: " 081234567890 ",
  detailAddress: " Jalan Melati Nomor 10 ",
  provinceName: " Jawa Barat ",
  cityName: " Bandung ",
  districtName: " Cicendo ",
  postalCode: " 40171 ",
};

function postRequest(body: unknown, origin?: string) {
  return new NextRequest("http://localhost/api/profile/addresses", {
    method: "POST",
    headers: {
      host: "localhost",
      "content-type": "application/json",
      ...(origin ? { origin } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function patchRequest(id: string, body: unknown, origin?: string) {
  return new NextRequest(`http://localhost/api/profile/addresses/${id}`, {
    method: "PATCH",
    headers: {
      host: "localhost",
      "content-type": "application/json",
      ...(origin ? { origin } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function patch(id: string, body: unknown, origin?: string) {
  return PATCH(patchRequest(id, body, origin), { params: Promise.resolve({ id }) });
}

function deleteRequest(id: string, body?: string, origin?: string) {
  return new NextRequest(`http://localhost/api/profile/addresses/${id}`, {
    method: "DELETE",
    headers: { host: "localhost", ...(origin ? { origin } : {}) },
    ...(body === undefined ? {} : { body }),
  });
}

function deleteAddress(id: string, body?: string, origin?: string) {
  return DELETE(deleteRequest(id, body, origin), { params: Promise.resolve({ id }) });
}

function defaultRequest(id: string, body: unknown, origin?: string) {
  return new NextRequest(`http://localhost/api/profile/addresses/${id}/default`, {
    method: "PATCH",
    headers: {
      host: "localhost",
      "content-type": "application/json",
      ...(origin ? { origin } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function setDefault(id: string, body: unknown, origin?: string) {
  return PATCH_DEFAULT(defaultRequest(id, body, origin), { params: Promise.resolve({ id }) });
}

function expectNoStore(response: Response) {
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
}

describe("GET /api/profile/addresses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } } as never);
    mockGetUserAddresses.mockResolvedValue([]);
  });

  it.each([
    ["sesi null", null],
    ["user tanpa id", { user: {} }],
  ])("menolak %s tanpa memanggil service", async (_label, session) => {
    mockAuth.mockResolvedValue(session as never);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectNoStore(response);
    expect(mockGetUserAddresses).not.toHaveBeenCalled();
  });

  it("mengirim id sesi ke service dan mengembalikan daftar kosong", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ addresses: [] });
    expectNoStore(response);
    expect(mockGetUserAddresses).toHaveBeenCalledExactlyOnceWith("user-1");
  });

  it("mengembalikan DTO dengan timestamp ISO tanpa field userId", async () => {
    const address = {
      id: "address-1",
      label: "Rumah",
      recipientName: "Penerima",
      recipientPhone: "081234567890",
      detailAddress: "Jalan Melati Nomor 10",
      destinationId: null,
      provinceCity: "Jawa Barat, Bandung",
      provinceName: "Jawa Barat",
      cityName: "Bandung",
      districtName: "Cicendo",
      postalCode: "40171",
      isDefault: true,
      createdAt: "2026-10-01T01:02:03.000Z",
      updatedAt: "2026-10-02T04:05:06.000Z",
    };
    mockGetUserAddresses.mockResolvedValue([address]);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ addresses: [address] });
    expect(body.addresses[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(body.addresses[0].updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(body.addresses[0]).not.toHaveProperty("userId");
    expectNoStore(response);
  });

  it("mengembalikan 500 generik dan tidak mencatat data pribadi ketika service gagal", async () => {
    mockGetUserAddresses.mockRejectedValue(new Error("DB error: 081234567890"));

    const response = await GET();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
    expectNoStore(response);
    expect(logError).toHaveBeenCalledWith("GET /api/profile/addresses gagal", {
      errorName: "Error",
    });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("081234567890");
  });
});

describe("POST /api/profile/addresses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } } as never);
    mockCreateUserAddress.mockResolvedValue([]);
  });

  it.each([
    ["sesi null", null],
    ["user tanpa id", { user: {} }],
  ])("menolak %s sebelum memanggil writer", async (_label, session) => {
    mockAuth.mockResolvedValue(session as never);

    const response = await POST(postRequest(validAddress));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectNoStore(response);
    expect(mockCreateUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak origin asing sebelum parsing dan writer", async () => {
    const response = await POST(postRequest("{rusak", "https://asing.test"));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expectNoStore(response);
    expect(mockCreateUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it.each([
    ["JSON rusak", "{rusak"],
    ["null", null],
    ["array", []],
    ["tipe salah", { ...validAddress, postalCode: 40171 }],
    ["userId", { ...validAddress, userId: "user-lain" }],
    ["isDefault", { ...validAddress, isDefault: true }],
    ["provinceCity", { ...validAddress, provinceCity: "Palsu" }],
    ["id", { ...validAddress, id: "palsu" }],
    ["timestamp", { ...validAddress, createdAt: "2026-10-03" }],
    ["updatedAt", { ...validAddress, updatedAt: "2026-10-03" }],
  ])("menolak %s sebagai 400 tanpa writer", async (_label, body) => {
    const response = await POST(postRequest(body));

    expect(response.status).toBe(400);
    expect((await response.json()).error).toEqual(expect.any(String));
    expectNoStore(response);
    expect(mockCreateUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengirim input tertrim dan owner sesi, lalu menginvalidasi setelah writer sukses", async () => {
    const addresses = [{ id: "alamat-1" }] as never;
    mockCreateUserAddress.mockResolvedValue(addresses);

    const response = await POST(postRequest(validAddress));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ addresses });
    expectNoStore(response);
    expect(mockCreateUserAddress).toHaveBeenCalledExactlyOnceWith("user-1", {
      label: "Rumah",
      recipientName: "Penerima Test",
      recipientPhone: "081234567890",
      detailAddress: "Jalan Melati Nomor 10",
      provinceName: "Jawa Barat",
      cityName: "Bandung",
      districtName: "Cicendo",
      postalCode: "40171",
      destinationId: null,
    });
    expect(revalidateCatalog).toHaveBeenCalledOnce();
    expect(mockCreateUserAddress.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(revalidateCatalog).mock.invocationCallOrder[0]
    );
  });

  it("mengembalikan 409 saat limit tercapai tanpa invalidasi", async () => {
    mockCreateUserAddress.mockRejectedValue(
      new AddressBusinessError("Maksimal 3 alamat per pengguna.", 409)
    );

    const response = await POST(postRequest(validAddress));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Maksimal 3 alamat per pengguna." });
    expectNoStore(response);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengembalikan 401 ketika service menemukan owner hilang", async () => {
    mockCreateUserAddress.mockRejectedValue(new AddressBusinessError("Harus login dulu.", 401));

    const response = await POST(postRequest(validAddress));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectNoStore(response);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengembalikan 500 generik tanpa mencatat PII dan tanpa invalidasi", async () => {
    mockCreateUserAddress.mockRejectedValue(new Error("DB error: 081234567890 Jalan Melati"));

    const response = await POST(postRequest(validAddress));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
    expectNoStore(response);
    expect(logError).toHaveBeenCalledWith("POST /api/profile/addresses gagal", {
      errorName: "Error",
    });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("081234567890");
    expect(JSON.stringify(logError.mock.calls)).not.toContain("Jalan Melati");
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/profile/addresses/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "owner-1" } } as never);
    mockUpdateUserAddress.mockResolvedValue([]);
  });

  it.each([
    ["sesi null", null],
    ["user tanpa id", { user: {} }],
  ])("menolak %s sebelum writer", async (_label, session) => {
    mockAuth.mockResolvedValue(session as never);
    const response = await patch("opaque-id", { label: "Rumah" });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectNoStore(response);
    expect(mockUpdateUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak origin asing sebelum parsing dan writer", async () => {
    const response = await patch("opaque-id", "{rusak", "https://asing.test");

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expectNoStore(response);
    expect(mockUpdateUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it.each([
    ["JSON rusak", "{rusak"],
    ["objek kosong", {}],
    ["null", null],
    ["array", []],
    ["tipe salah", { label: 123 }],
    ["null pada label", { label: null }],
    ["null pada cityName", { cityName: null }],
    ["lokasi parsial", { provinceName: "Jawa Barat" }],
    ["destinationId saja", { destinationId: null }],
    ["id", { label: "Rumah", id: "baru" }],
    ["userId", { label: "Rumah", userId: "owner-2" }],
    ["provinceCity", { label: "Rumah", provinceCity: "Palsu" }],
    ["isDefault", { label: "Rumah", isDefault: true }],
    ["createdAt", { label: "Rumah", createdAt: "2026-10-03" }],
    ["updatedAt", { label: "Rumah", updatedAt: "2026-10-03" }],
    ["field asing", { label: "Rumah", role: "admin" }],
  ])("menolak %s sebagai 400 sebelum lookup", async (_label, body) => {
    const response = await patch("opaque-id", body);

    expect(response.status).toBe(400);
    expect((await response.json()).error).toEqual(expect.any(String));
    expectNoStore(response);
    expect(mockUpdateUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengirim id opaque, owner sesi, dan hasil trim schema ke service", async () => {
    const addresses = [{ id: "opaque-id" }] as never;
    mockUpdateUserAddress.mockResolvedValue(addresses);
    const response = await patch("opaque-id", { label: " Rumah ", recipientPhone: " 081234567890 " });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ addresses });
    expectNoStore(response);
    expect(mockUpdateUserAddress).toHaveBeenCalledExactlyOnceWith("owner-1", "opaque-id", {
      label: "Rumah",
      recipientPhone: "081234567890",
    });
    expect(revalidateCatalog).toHaveBeenCalledOnce();
    expect(mockUpdateUserAddress.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(revalidateCatalog).mock.invocationCallOrder[0]
    );
  });

  it("meneruskan seluruh lokasi tertrim termasuk destinationId null", async () => {
    const response = await patch("opaque-id", {
      provinceName: " Jawa Timur ", cityName: " Surabaya ", districtName: " Tegalsari ",
      postalCode: " 60262 ", destinationId: null,
    });

    expect(response.status).toBe(200);
    expectNoStore(response);
    expect(mockUpdateUserAddress).toHaveBeenCalledExactlyOnceWith("owner-1", "opaque-id", {
      provinceName: "Jawa Timur", cityName: "Surabaya", districtName: "Tegalsari",
      postalCode: "60262", destinationId: null,
    });
  });

  it.each([
    [404, "Alamat tidak ditemukan."],
    [401, "Harus login dulu."],
  ] as const)("meneruskan business error %i tanpa invalidasi", async (status, message) => {
    mockUpdateUserAddress.mockRejectedValue(new AddressBusinessError(message, status));
    const response = await patch("opaque-id", { label: "Rumah" });

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: message });
    expectNoStore(response);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengembalikan 500 generik tanpa mencatat PII dan tanpa invalidasi", async () => {
    mockUpdateUserAddress.mockRejectedValue(new Error("DB: 081234567890 Jalan Melati"));
    const response = await patch("opaque-id", { label: "Rumah" });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
    expectNoStore(response);
    expect(logError).toHaveBeenCalledWith("PATCH /api/profile/addresses/[id] gagal", {
      errorName: "Error",
    });
    expect(JSON.stringify(logError.mock.calls)).not.toMatch(/081234567890|Jalan Melati/);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menginvalidasi hanya setelah service selesai", async () => {
    let resolveUpdate!: (addresses: never) => void;
    mockUpdateUserAddress.mockReturnValue(new Promise((resolve) => { resolveUpdate = resolve; }));
    const pending = patch("opaque-id", { label: "Rumah" });
    await vi.waitFor(() => expect(mockUpdateUserAddress).toHaveBeenCalledOnce());
    expect(revalidateCatalog).not.toHaveBeenCalled();

    resolveUpdate([] as never);
    const response = await pending;
    expect(response.status).toBe(200);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });
});

describe("PATCH /api/profile/addresses/[id]/default", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "owner-1" } } as never);
    mockSetDefaultUserAddress.mockResolvedValue({ addresses: [], changed: false });
  });

  it.each([
    ["sesi null", null],
    ["user tanpa id", { user: {} }],
  ])("menolak %s sebelum writer", async (_label, session) => {
    mockAuth.mockResolvedValue(session as never);
    const response = await setDefault("opaque-id", {});

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectNoStore(response);
    expect(mockSetDefaultUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak origin asing sebelum body rusak diparse", async () => {
    const response = await setDefault("opaque-id", "{rusak", "https://asing.test");

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expectNoStore(response);
    expect(mockSetDefaultUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it.each([
    ["body kosong", undefined],
    ["JSON rusak", "{rusak"],
    ["null", null],
    ["array", []],
    ["angka", "42"],
    ["string", '"alamat"'],
    ["boolean", "true"],
    ["isDefault", { isDefault: true }],
    ["userId", { userId: "owner-lain" }],
    ["id", { id: "alamat-lain" }],
    ["field asing", { role: "admin" }],
  ])("menolak %s sebagai 400 sebelum lookup", async (_label, body) => {
    const response = await setDefault("opaque-id", body);

    expect(response.status).toBe(400);
    expect((await response.json()).error).toEqual(expect.any(String));
    expectNoStore(response);
    expect(mockSetDefaultUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it.each(["{}", "{ \n }"])("menerima body JSON %j tanpa Origin dan mengirim owner sesi serta id opaque", async (body) => {
    const addresses = [{ id: "opaque-id" }] as never;
    mockSetDefaultUserAddress.mockResolvedValue({ addresses, changed: false });

    const response = await setDefault("opaque-id", body);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ addresses });
    expectNoStore(response);
    expect(mockSetDefaultUserAddress).toHaveBeenCalledExactlyOnceWith("owner-1", "opaque-id");
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menginvalidasi hanya setelah transaksi berubah selesai", async () => {
    let resolveService!: (result: { addresses: []; changed: boolean }) => void;
    mockSetDefaultUserAddress.mockReturnValue(new Promise((resolve) => { resolveService = resolve; }));
    const pending = setDefault("opaque-id", {});
    await vi.waitFor(() => expect(mockSetDefaultUserAddress).toHaveBeenCalledOnce());
    expect(revalidateCatalog).not.toHaveBeenCalled();

    resolveService({ addresses: [], changed: true });
    const response = await pending;
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ addresses: [] });
    expectNoStore(response);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
    expect(mockSetDefaultUserAddress.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(revalidateCatalog).mock.invocationCallOrder[0]
    );
  });

  it.each([
    [404, "Alamat tidak ditemukan."],
    [401, "Harus login dulu."],
  ] as const)("meneruskan business error %i tanpa invalidasi", async (status, message) => {
    mockSetDefaultUserAddress.mockRejectedValue(new AddressBusinessError(message, status));
    const response = await setDefault("opaque-id", {});

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: message });
    expectNoStore(response);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengembalikan 500 generik tanpa mencatat PII dan tanpa invalidasi", async () => {
    mockSetDefaultUserAddress.mockRejectedValue(new Error("DB: 081234567890 Jalan Melati"));
    const response = await setDefault("opaque-id", {});

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
    expectNoStore(response);
    expect(logError).toHaveBeenCalledWith("PATCH /api/profile/addresses/[id]/default gagal", {
      errorName: "Error",
    });
    expect(JSON.stringify(logError.mock.calls)).not.toMatch(/081234567890|Jalan Melati/);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/profile/addresses/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "owner-1" } } as never);
    mockDeleteUserAddress.mockResolvedValue([]);
  });

  it.each([
    ["sesi null", null],
    ["user tanpa id", { user: {} }],
  ])("menolak %s sebelum membaca body atau memanggil writer", async (_label, session) => {
    mockAuth.mockResolvedValue(session as never);
    const response = await deleteAddress("opaque-id", "{}");

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Harus login dulu." });
    expectNoStore(response);
    expect(mockDeleteUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("menolak origin asing sebelum memeriksa body", async () => {
    const response = await deleteAddress("opaque-id", "{}", "https://asing.test");

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expectNoStore(response);
    expect(mockDeleteUserAddress).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it.each(["{}", "null", " ", "\n", "42", '"alamat"', "{rusak", "\uFEFF"])(
    "menolak body nonkosong %j sebelum lookup",
    async (body) => {
      const response = await deleteAddress("opaque-id", body);

      expect(response.status).toBe(400);
      expect((await response.json()).error).toEqual(expect.any(String));
      expectNoStore(response);
      expect(mockDeleteUserAddress).not.toHaveBeenCalled();
      expect(revalidateCatalog).not.toHaveBeenCalled();
    }
  );

  it.each([undefined, ""])("menerima body kosong %j dan meneruskan id opaque milik sesi", async (body) => {
    const addresses = [{ id: "alamat-lain", isDefault: true }] as never;
    mockDeleteUserAddress.mockResolvedValue(addresses);

    const response = await deleteAddress("opaque-id", body);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ addresses });
    expectNoStore(response);
    expect(mockDeleteUserAddress).toHaveBeenCalledExactlyOnceWith("owner-1", "opaque-id");
    expect(revalidateCatalog).toHaveBeenCalledOnce();
  });

  it("menginvalidasi hanya setelah service selesai", async () => {
    let resolveService!: (addresses: never) => void;
    mockDeleteUserAddress.mockReturnValue(new Promise((resolve) => { resolveService = resolve; }));
    const pending = deleteAddress("opaque-id");
    await vi.waitFor(() => expect(mockDeleteUserAddress).toHaveBeenCalledOnce());
    expect(revalidateCatalog).not.toHaveBeenCalled();

    resolveService([] as never);
    const response = await pending;
    expect(response.status).toBe(200);
    expectNoStore(response);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
    expect(mockDeleteUserAddress.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(revalidateCatalog).mock.invocationCallOrder[0]
    );
  });

  it.each([
    [404, "Alamat tidak ditemukan."],
    [401, "Harus login dulu."],
  ] as const)("meneruskan business error %i tanpa invalidasi", async (status, message) => {
    mockDeleteUserAddress.mockRejectedValue(new AddressBusinessError(message, status));
    const response = await deleteAddress("opaque-id");

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: message });
    expectNoStore(response);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("mengembalikan 500 generik tanpa mencatat PII atau menginvalidasi", async () => {
    mockDeleteUserAddress.mockRejectedValue(new Error("DB: 081234567890 Jalan Melati"));
    const response = await deleteAddress("opaque-id");

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal memproses alamat. Coba lagi." });
    expectNoStore(response);
    expect(logError).toHaveBeenCalledWith("DELETE /api/profile/addresses/[id] gagal", {
      errorName: "Error",
    });
    expect(JSON.stringify(logError.mock.calls)).not.toMatch(/081234567890|Jalan Melati/);
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });
});
