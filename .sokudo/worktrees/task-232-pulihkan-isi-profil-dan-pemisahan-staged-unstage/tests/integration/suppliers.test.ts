import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { GET, POST } from "@/app/api/admin/suppliers/route";
import { PATCH } from "@/app/api/admin/suppliers/[id]/route";
import { prisma } from "@/lib/prisma";
import { resetDb } from "../helpers/db";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

function request(method: string, body?: unknown, path = "/api/admin/suppliers") {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe("admin suppliers API", () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("creates, lists, edits, and deactivates a supplier", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "admin-1", role: "admin" } } as never);
    const created = await POST(request("POST", {
      name: "  Aroma Nusantara  ",
      contactName: "  Rani  ",
      email: "supplier@test.dev",
    }));
    expect(created.status).toBe(201);
    const supplier = await created.json();
    expect(supplier).toMatchObject({ name: "Aroma Nusantara", contactName: "Rani", isActive: true });

    const listed = await GET(request("GET"));
    expect(listed.status).toBe(200);
    expect(await listed.json()).toMatchObject([{ id: supplier.id, name: "Aroma Nusantara" }]);

    const updated = await PATCH(request("PATCH", { phone: "081234567890", isActive: false }, `/api/admin/suppliers/${supplier.id}`), {
      params: Promise.resolve({ id: supplier.id }),
    });
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({ phone: "081234567890", isActive: false });
    expect(await prisma.supplier.count()).toBe(1);
  });

  it("rejects invalid supplier fields and empty patches", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "admin-1", role: "admin" } } as never);
    expect((await POST(request("POST", { name: "A", email: "not-an-email" }))).status).toBe(400);
    const response = await PATCH(request("PATCH", {}, "/api/admin/suppliers/missing"), {
      params: Promise.resolve({ id: "missing" }),
    });
    expect(response.status).toBe(400);
    expect(await prisma.supplier.count()).toBe(0);
  });

  it.each([
    { label: "tanpa sesi", session: null },
    { label: "role user", session: { user: { id: "user-1", role: "user" } } },
  ])("rejects $label on all methods", async ({ session }) => {
    vi.mocked(auth).mockResolvedValue(session as never);
    const getResponse = await GET(request("GET"));
    const postResponse = await POST(request("POST", { name: "Supplier Test" }));
    const patchResponse = await PATCH(request("PATCH", { isActive: false }, "/api/admin/suppliers/id"), {
      params: Promise.resolve({ id: "id" }),
    });
    expect([getResponse.status, postResponse.status, patchResponse.status]).toEqual([403, 403, 403]);
    expect(await prisma.supplier.count()).toBe(0);
  });
});
