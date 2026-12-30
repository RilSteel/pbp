import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), findUnique: vi.fn(), update: vi.fn(), revalidate: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { note: { findUnique: mocks.findUnique, update: mocks.update } } }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: mocks.revalidate }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ warn: vi.fn() }) }));

import { PATCH } from "@/app/api/admin/notes/[id]/route";

const existing = { id: "note-1", label: "Rose", slug: "rose" };
const context = () => ({ params: Promise.resolve({ id: existing.id }) });
function rawRequest(body: string, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/admin/notes/note-1", {
    method: "PATCH", headers: { host: "localhost", origin, "content-type": "application/json" }, body,
  });
}
function request(body: unknown) {
  return rawRequest(JSON.stringify(body));
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } });
  mocks.findUnique.mockResolvedValue(existing);
  mocks.update.mockResolvedValue(existing);
});

describe("T1 PATCH note validation", () => {
  it.each(["", "   ", "\t\n"])("rejects an empty label: %j", async (label) => {
    const response = await PATCH(request({ label }), context());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "label: Nama note wajib diisi." });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each(["{", '{"label":', ""])("rejects malformed JSON: %j", async (body) => {
    const response = await PATCH(rawRequest(body), context());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Body request bukan JSON valid." });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each([null, [], { label: 3 }, { label: "a".repeat(101) }, { emoji: {} }, { category: [] }].map((body) => ({ body })))(
    "rejects invalid field types or label length: $body", async ({ body }) => {
      const response = await PATCH(request(body), context());
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: expect.any(String) });
      expect(mocks.findUnique).not.toHaveBeenCalled();
      expect(mocks.update).not.toHaveBeenCalled();
    },
  );

  it.each([
    { body: null, error: "Data note harus berupa objek." },
    { body: { label: false }, error: "label: Nama note harus berupa teks." },
    { body: { emoji: false }, error: "emoji: Emoji harus berupa teks." },
    { body: { imageUrl: false }, error: "imageUrl: URL gambar harus berupa teks." },
    { body: { category: false }, error: "category: Kategori harus berupa teks." },
    { body: { description: false }, error: "description: Deskripsi harus berupa teks." },
    { body: { color: false }, error: "color: Warna harus berupa teks." },
    { body: { accent: false }, error: "accent: Aksen harus berupa teks." },
  ])("returns an Indonesian error for invalid input: $body", async ({ body, error }) => {
    const response = await PATCH(request(body), context());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it.each(["a", "a".repeat(100)])("trims a valid label at its boundary: %j", async (label) => {
    mocks.findUnique.mockResolvedValueOnce(existing).mockResolvedValueOnce(null);
    const response = await PATCH(request({ label: ` ${label} ` }), context());
    expect(response.status).toBe(200);
    expect(mocks.findUnique.mock.calls).toEqual([[{ where: { id: "note-1" } }], [{ where: { slug: label } }]]);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" }, data: { label, slug: label } });
    expect(mocks.revalidate).toHaveBeenCalledExactlyOnceWith();
  });

  it.each([
    { field: "category", max: 100 },
    { field: "description", max: 2000 },
    { field: "color", max: 100 },
    { field: "accent", max: 50 },
  ].flatMap(({ field, max }) => ["", " \t\n ", "a".repeat(max + 1)].map((value) => ({ field, value }))))(
    "rejects a blank or overlong $field", async ({ field, value }) => {
      const response = await PATCH(request({ [field]: value }), context());
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: expect.stringContaining(`${field}: `) });
      expect(mocks.findUnique).not.toHaveBeenCalled();
      expect(mocks.update).not.toHaveBeenCalled();
      expect(mocks.revalidate).not.toHaveBeenCalled();
    },
  );

  it.each([
    { field: "category", max: 100 },
    { field: "description", max: 2000 },
    { field: "color", max: 100 },
    { field: "accent", max: 50 },
    { field: "emoji", max: 16 },
  ].flatMap(({ field, max }) => ["a", "a".repeat(max)].map((value) => ({ field, value }))))(
    "accepts and trims $field at its length boundaries", async ({ field, value }) => {
      const response = await PATCH(request({ [field]: ` ${value} ` }), context());
      expect(response.status).toBe(200);
      expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" }, data: { [field]: value } });
      expect(mocks.revalidate).toHaveBeenCalledExactlyOnceWith();
    },
  );

  it.each(["not a URL", "null", "/note.jpg"])("rejects an invalid image URL: %j", async (imageUrl) => {
    const response = await PATCH(request({ imageUrl }), context());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "imageUrl: URL gambar gak valid." });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("rejects an overlong emoji", async () => {
    const response = await PATCH(request({ emoji: "a".repeat(17) }), context());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "emoji: Emoji maksimal 16 karakter." });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("preserves the slug conflict response without writing", async () => {
    mocks.findUnique.mockResolvedValueOnce(existing).mockResolvedValueOnce({ id: "note-2", slug: "oud" });
    const response = await PATCH(request({ label: " Oud " }), context());
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Slug "oud" udah kepake note lain.' });
    expect(mocks.findUnique.mock.calls).toEqual([[{ where: { id: "note-1" } }], [{ where: { slug: "oud" } }]]);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("allows a slug already owned by this note", async () => {
    const response = await PATCH(request({ label: "ROSE" }), context());
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" }, data: { label: "ROSE", slug: "rose" } });
  });

  it("keeps every NoteForm field and trims domain strings in a valid update", async () => {
    const fields = {
      emoji: "", imageUrl: "https://example.test/note.jpg", category: "Floral",
      description: " Aroma mawar ", color: "bg-yellow-50 border-yellow-100", accent: "#C4944A",
    };
    const response = await PATCH(request({ label: "Rose", ...fields, id: "ignored", slug: "ignored" }), context());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(existing);
    expect(mocks.findUnique).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" } });
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" }, data: { ...fields, description: "Aroma mawar" } });
    expect(mocks.revalidate).toHaveBeenCalledExactlyOnceWith();
  });

  it("only updates supplied fields and preserves empty-image clearing", async () => {
    const response = await PATCH(request({ imageUrl: "" }), context());
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" }, data: { imageUrl: null } });
  });

  it("passes image removal from NoteForm to Prisma as null", async () => {
    const response = await PATCH(request({ imageUrl: null }), context());
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "note-1" }, data: { imageUrl: null } });
  });

  it("returns 404 when the note is missing", async () => {
    mocks.findUnique.mockResolvedValueOnce(null);
    const response = await PATCH(request({ label: "Rose" }), context());
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Note gak ketemu." });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("keeps the admin and same-origin guards ahead of parsing", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    const unauthenticated = await PATCH(rawRequest("{"), context());
    expect(unauthenticated.status).toBe(403);
    expect(await unauthenticated.json()).toEqual({ error: "Cuma admin yang bisa ubah note." });
    const crossOrigin = await PATCH(rawRequest("{", "http://other.test"), context());
    expect(crossOrigin.status).toBe(403);
    expect(await crossOrigin.json()).toEqual({ error: "Forbidden" });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
