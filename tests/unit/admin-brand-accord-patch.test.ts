import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  brandFindUnique: vi.fn(),
  brandUpdate: vi.fn(),
  brandDelete: vi.fn(),
  accordFindUnique: vi.fn(),
  accordUpdate: vi.fn(),
  accordDelete: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    brand: {
      findUnique: mocks.brandFindUnique,
      update: mocks.brandUpdate,
      delete: mocks.brandDelete,
    },
    accordTag: {
      findUnique: mocks.accordFindUnique,
      update: mocks.accordUpdate,
      delete: mocks.accordDelete,
    },
  },
}));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: mocks.revalidate }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ warn: vi.fn() }) }));

import {
  DELETE as deleteBrand,
  PATCH as patchBrand,
} from "@/app/api/admin/brands/[id]/route";
import {
  DELETE as deleteAccord,
  PATCH as patchAccord,
} from "@/app/api/admin/accords/[id]/route";

type PatchHandler = typeof patchBrand;

const cases = [
  {
    label: "brand",
    path: "/api/admin/brands/brand-1",
    id: "brand-1",
    handler: patchBrand,
    deleteHandler: deleteBrand,
    existing: { id: "brand-1", name: "Lama", slug: "lama" },
    findUnique: mocks.brandFindUnique,
    update: mocks.brandUpdate,
    delete: mocks.brandDelete,
    minName: "ab",
    maxName: "a".repeat(100),
    tooShortName: "a",
    tooLongName: "a".repeat(101),
    expectedObjectError: "Data brand harus berupa objek.",
    expectedTypeError: "name: Nama brand harus berupa teks.",
  },
  {
    label: "accord",
    path: "/api/admin/accords/accord-1",
    id: "accord-1",
    handler: patchAccord,
    deleteHandler: deleteAccord,
    existing: { id: "accord-1", name: "Lama" },
    findUnique: mocks.accordFindUnique,
    update: mocks.accordUpdate,
    delete: mocks.accordDelete,
    minName: "a",
    maxName: "a".repeat(100),
    tooShortName: "",
    tooLongName: "a".repeat(101),
    expectedObjectError: "Data accord harus berupa objek.",
    expectedTypeError: "name: Nama accord harus berupa teks.",
  },
] as const;

function rawRequest(path: string, body: string, origin = "http://localhost") {
  return new NextRequest(`http://localhost${path}`, {
    method: "PATCH",
    headers: { host: "localhost", origin, "content-type": "application/json" },
    body,
  });
}

function request(path: string, body: unknown, origin?: string) {
  return rawRequest(path, JSON.stringify(body), origin);
}

function deleteRequest(path: string) {
  return new NextRequest(`http://localhost${path}`, {
    method: "DELETE",
    headers: { host: "localhost", origin: "http://localhost" },
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function call(
  handler: PatchHandler,
  path: string,
  id: string,
  body: unknown,
) {
  return handler(request(path, body), context(id));
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } });
  mocks.brandFindUnique.mockResolvedValue(cases[0].existing);
  mocks.brandUpdate.mockImplementation(async ({ data }) => ({ ...cases[0].existing, ...data }));
  mocks.accordFindUnique.mockResolvedValue(cases[1].existing);
  mocks.accordUpdate.mockImplementation(async ({ data }) => ({ ...cases[1].existing, ...data }));
});

describe.each(cases)("PATCH admin $label validation", (routeCase) => {
  it.each([
    { body: null, errorKey: "expectedObjectError" as const },
    { body: [], errorKey: "expectedObjectError" as const },
    { body: { name: null }, errorKey: "expectedTypeError" as const },
    { body: { name: [] }, errorKey: "expectedTypeError" as const },
    { body: { name: 42 }, errorKey: "expectedTypeError" as const },
  ])("rejects invalid input in Indonesian without database access: $body", async ({ body, errorKey }) => {
    const response = await call(routeCase.handler, routeCase.path, routeCase.id, body);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: routeCase[errorKey] });
    expect(routeCase.findUnique).not.toHaveBeenCalled();
    expect(routeCase.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each(["{", '{"name":', ""])("rejects malformed JSON without database access: %j", async (body) => {
    const response = await routeCase.handler(rawRequest(routeCase.path, body), context(routeCase.id));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Body request bukan JSON valid." });
    expect(routeCase.findUnique).not.toHaveBeenCalled();
    expect(routeCase.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each(["tooShortName", "tooLongName"] as const)("rejects the $label name boundary: %s", async (key) => {
    const response = await call(routeCase.handler, routeCase.path, routeCase.id, { name: routeCase[key] });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.stringMatching(/^name: /) });
    expect(routeCase.findUnique).not.toHaveBeenCalled();
    expect(routeCase.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each(["minName", "maxName"] as const)("accepts and trims the $label name boundary: %s", async (key) => {
    const name = routeCase[key];
    routeCase.findUnique
      .mockResolvedValueOnce(routeCase.existing)
      .mockResolvedValueOnce(null);
    const response = await call(routeCase.handler, routeCase.path, routeCase.id, { name: ` ${name} ` });

    expect(response.status).toBe(200);
    expect(routeCase.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: routeCase.id },
      data: routeCase.label === "brand" ? { name, slug: name } : { name },
    });
    expect(mocks.revalidate).toHaveBeenCalledExactlyOnceWith();
  });

  it("preserves the duplicate conflict without mutation", async () => {
    routeCase.findUnique
      .mockResolvedValueOnce(routeCase.existing)
      .mockResolvedValueOnce({ ...routeCase.existing, id: `${routeCase.id}-other` });

    const response = await call(routeCase.handler, routeCase.path, routeCase.id, { name: "Duplikat" });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: expect.stringContaining("udah ada") });
    expect(routeCase.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("preserves the 404 response after valid input", async () => {
    routeCase.findUnique.mockResolvedValueOnce(null);

    const response = await call(routeCase.handler, routeCase.path, routeCase.id, { name: "Valid" });

    expect(response.status).toBe(404);
    expect(routeCase.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("keeps the admin and same-origin guards ahead of parsing", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    const unauthenticated = await routeCase.handler(rawRequest(routeCase.path, "{"), context(routeCase.id));
    expect(unauthenticated.status).toBe(403);

    const crossOrigin = await routeCase.handler(
      rawRequest(routeCase.path, "{", "http://other.test"),
      context(routeCase.id),
    );
    expect(crossOrigin.status).toBe(403);
    expect(routeCase.findUnique).not.toHaveBeenCalled();
    expect(routeCase.update).not.toHaveBeenCalled();
  });

  it("preserves the DELETE guard for records that are still in use", async () => {
    routeCase.findUnique.mockResolvedValueOnce({
      ...routeCase.existing,
      _count: { parfums: 1 },
    });

    const response = await routeCase.deleteHandler(
      deleteRequest(routeCase.path),
      context(routeCase.id),
    );

    expect(response.status).toBe(409);
    expect(routeCase.delete).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});

it("preserves brand slug generation from the validated trimmed name", async () => {
  mocks.brandFindUnique
    .mockResolvedValueOnce(cases[0].existing)
    .mockResolvedValueOnce(null);

  const response = await call(patchBrand, cases[0].path, cases[0].id, {
    name: "  Nama Baru  ",
  });

  expect(response.status).toBe(200);
  expect(mocks.brandFindUnique).toHaveBeenNthCalledWith(2, {
    where: { slug: "nama-baru" },
  });
  expect(mocks.brandUpdate).toHaveBeenCalledExactlyOnceWith({
    where: { id: cases[0].id },
    data: { name: "Nama Baru", slug: "nama-baru" },
  });
});
