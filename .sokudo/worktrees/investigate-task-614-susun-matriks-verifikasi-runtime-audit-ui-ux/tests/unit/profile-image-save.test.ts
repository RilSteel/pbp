import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), update: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { update: mocks.update } } }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: mocks.revalidate }));
vi.mock("@/lib/security-log", () => ({ logSecurityEvent: vi.fn() }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ warn: vi.fn() }) }));

import { PATCH } from "@/app/api/profile/route";

const ownImage = "https://res.cloudinary.com/synthetic-cloud/image/upload/v123/vie-fragrance/profiles/user-1/avatar.jpg";
function request(body: unknown, origin = "http://localhost") {
  return rawRequest(JSON.stringify(body), origin);
}
function rawRequest(body: string, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/profile", {
    method: "PATCH", headers: { host: "localhost", origin, "content-type": "application/json" },
    body,
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "synthetic-cloud");
  mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "user" } });
  mocks.update.mockResolvedValue({ name: "User", image: ownImage, website: null });
});
afterEach(() => vi.unstubAllEnvs());

describe("profile image ownership on save", () => {
  it.each(["{", '{"name":', ""])("rejects malformed JSON without updating the profile: %j", async (body) => {
    const res = await PATCH(rawRequest(body));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Body request bukan JSON valid." });
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each([
    null, [], "User", 123, true,
    {}, { name: null }, { name: 123 }, { name: true }, { name: [] }, { name: {} },
    { name: "" }, { name: "   " }, { name: "a".repeat(51) },
    { name: "User", image: false }, { name: "User", image: [] }, { name: "User", image: {} },
    { name: "User", website: 123 }, { name: "User", website: false },
    { name: "User", website: [] }, { name: "User", website: {} },
    { name: "User", website: "" }, { name: "User", website: "javascript:alert(1)" },
    { name: "User", website: "ftp://example.test" },
    { name: "User", website: `https://example.test/${"a".repeat(180)}` },
  ].map((body) => ({ body })))("rejects an invalid payload with a JSON error before any update: $body", async ({ body }) => {
    const res = await PATCH(request(body));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: expect.any(String) });
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each(["a", "a".repeat(50)])("accepts a trimmed name at the length boundary: %j", async (name) => {
    const res = await PATCH(request({ name: ` ${name} ` }));
    expect(res.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "user-1" }, data: { name } });
  });

  it.each(["http://example.test", "https://example.test", `https://example.test/${"a".repeat(179)}`, null])(
    "accepts a valid or cleared website: %j", async (website) => {
      const res = await PATCH(request({ name: "User", website }));
      expect(res.status).toBe(200);
      expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
        where: { id: "user-1" }, data: { name: "User", website },
      });
    },
  );

  it("saves only the session owner's image and ignores a client user id", async () => {
    const res = await PATCH(request({ name: " User ", image: ownImage, userId: "user-2" }));
    expect(res.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "user-1" }, data: { name: "User", image: ownImage },
    });
    expect(mocks.revalidate).toHaveBeenCalledOnce();
  });

  it.each([
    "https://other.test/photo.jpg",
    "https://lh3.googleusercontent.com/photo.jpg",
    "/photo.jpg",
    ownImage.replace("synthetic-cloud", "other-cloud"),
    ownImage.replace("user-1", "user-2"),
    ownImage.replace("user-1/", "user-10/"),
    ownImage.replace("https:", "http:"),
    ownImage.replace("res.cloudinary.com", "res.cloudinary.com.other.test"),
    ownImage.replace("res.cloudinary.com", "user:pass@res.cloudinary.com"),
    ownImage.replace("/image/upload/", "/video/upload/"),
    ownImage.replace("/avatar.jpg", "/nested/avatar.jpg"),
    ownImage.replace("/avatar.jpg", "/other.jpg"),
    ownImage.replace("/avatar.jpg", "/avatar.svg"),
    ownImage.replace("user-1", "%75ser-1"),
    ownImage + "?query=1", ownImage + "#fragment", 123,
  ])("rejects an unowned or invalid image: %s", async (image) => {
    expect((await PATCH(request({ name: "User", image }))).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("permits a name-only change without resubmitting the old OAuth avatar", async () => {
    expect((await PATCH(request({ name: "User" }))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "user-1" }, data: { name: "User" } });
  });

  it("permits clearing an avatar", async () => {
    expect((await PATCH(request({ name: "User", image: null }))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "user-1" }, data: { name: "User", image: null } });
  });

  it("requires a session", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await PATCH(request({ name: "User", image: ownImage }))).status).toBe(401);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects cross-origin saves", async () => {
    expect((await PATCH(request({ name: "User", image: ownImage }, "https://other.test"))).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("fails closed if the cloud name is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "");
    expect((await PATCH(request({ name: "User", image: ownImage }))).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
