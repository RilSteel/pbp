import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  count: vi.fn(),
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
  hash: vi.fn(),
  changeRole: vi.fn(),
  deleteUser: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { count: mocks.count, findMany: mocks.findMany, findUnique: mocks.findUnique, create: mocks.create } },
}));
vi.mock("bcryptjs", () => ({ default: { hash: mocks.hash } }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: mocks.revalidate }));
vi.mock("@/lib/user-role-service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/user-role-service")>();
  return { ...actual, changeUserRole: mocks.changeRole, deleteUserByOwner: mocks.deleteUser };
});

import { GET, POST } from "@/app/api/admin/users/route";
import { PATCH, DELETE } from "@/app/api/admin/users/[id]/route";
import { UserRoleError, UserRoleServiceError } from "@/lib/user-role-service";

function request(path: string, method = "GET", body?: unknown) {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: { host: "localhost", origin: "http://localhost", ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

const context = (id = "user-2") => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "owner" } });
  mocks.count.mockResolvedValue(0);
  mocks.findMany.mockResolvedValue([]);
  mocks.findUnique.mockResolvedValue(null);
  mocks.hash.mockResolvedValue("synthetic-hash");
  mocks.create.mockResolvedValue({ id: "user-2", name: "User", email: "user@example.test", role: "user" });
  mocks.changeRole.mockResolvedValue({ id: "user-2", name: "User", email: "user@example.test", role: "admin" });
  mocks.deleteUser.mockResolvedValue(undefined);
});

describe("owner-only admin users routes", () => {
  it("returns 401 for an anonymous request before touching storage", async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await GET(request("/api/admin/users"))).status).toBe(401);
    expect((await PATCH(request("/api/admin/users/user-2", "PATCH", { role: "admin" }), context())).status).toBe(401);
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.changeRole).not.toHaveBeenCalled();
  });

  it("returns 403 for an admin on every existing method", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } });

    const responses = [
      await GET(request("/api/admin/users")),
      await POST(request("/api/admin/users", "POST", { name: "Akun Baru", email: "baru@example.test", password: "Rahasia123!" })),
      await PATCH(request("/api/admin/users/user-2", "PATCH", { role: "owner" }), context()),
      await DELETE(request("/api/admin/users/user-2", "DELETE"), context()),
    ];

    for (const response of responses) {
      expect(response.status).toBe(403);
      expect((await response.json()).error).toMatch(/tidak berwenang/i);
    }
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.changeRole).not.toHaveBeenCalled();
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("allows an owner to use GET, POST, PATCH, and DELETE", async () => {
    expect((await GET(request("/api/admin/users"))).status).toBe(200);
    expect((await POST(request("/api/admin/users", "POST", { name: "Akun Baru", email: "baru@example.test", password: "Rahasia123!" }))).status).toBe(201);
    expect((await PATCH(request("/api/admin/users/user-2", "PATCH", { role: "admin" }), context())).status).toBe(200);
    expect((await DELETE(request("/api/admin/users/user-2", "DELETE"), context())).status).toBe(200);
    expect(mocks.changeRole).toHaveBeenCalledExactlyOnceWith("owner-1", "user-2", "admin");
    expect(mocks.deleteUser).toHaveBeenCalledExactlyOnceWith("owner-1", "user-2");
  });

  it.each(["ADMIN", "Owner", "administrator", "", null, undefined])(
    "rejects non-canonical role input: %j",
    async (role) => {
      const response = await PATCH(request("/api/admin/users/user-2", "PATCH", { role }), context());
      expect(response.status).toBe(400);
      expect(mocks.changeRole).not.toHaveBeenCalled();
    },
  );

  it("maps role business errors and keeps revalidation after success only", async () => {
    mocks.changeRole.mockRejectedValueOnce(new UserRoleError("Owner terakhir tidak dapat diturunkan.", 409));
    const rejected = await PATCH(request("/api/admin/users/user-2", "PATCH", { role: "user" }), context());
    expect(rejected.status).toBe(409);
    expect(mocks.revalidate).not.toHaveBeenCalled();

    mocks.changeRole.mockRejectedValueOnce(new UserRoleServiceError(new Error("synthetic")));
    const failed = await PATCH(request("/api/admin/users/user-2", "PATCH", { role: "owner" }), context());
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({ error: "Gagal mengubah role pengguna. Coba lagi." });
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
