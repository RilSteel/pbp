import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), sign: vi.fn(), limited: vi.fn(), increment: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("cloudinary", () => ({ v2: { config: vi.fn(), utils: { api_sign_request: mocks.sign } } }));
vi.mock("@/lib/env", () => ({
  getCloudinaryApiKey: () => "synthetic-key",
  getCloudinaryApiSecret: () => "synthetic-secret",
}));
vi.mock("@/lib/rate-limit", () => ({
  rateLimitByIp: mocks.limited, incrementIp: mocks.increment,
  rateLimitErrorResponse: () => null,
}));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ warn: vi.fn() }) }));

import { POST } from "@/app/api/sign-cloudinary-params/route";

const folder = "vie-fragrance/profiles/user-1";
const timestamp = 1_792_454_400;
function request(params: unknown, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/sign-cloudinary-params", {
    method: "POST",
    headers: { host: "localhost", origin, "content-type": "application/json" },
    body: JSON.stringify({ paramsToSign: params }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "synthetic-cloud");
  vi.spyOn(Date, "now").mockReturnValue(timestamp * 1000);
  mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "user" } });
  mocks.limited.mockResolvedValue(false);
  mocks.increment.mockResolvedValue(undefined);
  mocks.sign.mockReturnValue("synthetic-signature");
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("profile upload signing", () => {
  it("requires a session with a user id", async () => {
    for (const session of [null, { user: { role: "admin" } }]) {
      mocks.auth.mockResolvedValue(session);
      expect((await POST(request({ timestamp }))).status).toBe(401);
    }
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it.each([undefined, folder])("forces the user's folder and public id (folder=%s)", async (clientFolder) => {
    const res = await POST(request({ timestamp, source: "uw", ...(clientFolder ? { folder: clientFolder } : {}) }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ signature: "synthetic-signature" });
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith({
      timestamp, source: "uw", folder, public_id: "avatar",
    }, "synthetic-secret");
    expect(mocks.limited).toHaveBeenCalledWith(expect.any(NextRequest), "cloudinary-sign", { sensitive: true });
    expect(mocks.increment).toHaveBeenCalledOnce();
  });

  it("signs the parameters configured by the profile widget", async () => {
    const params = { timestamp, source: "uw", folder, public_id: "avatar" };
    expect((await POST(request(params))).status).toBe(200);
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith(params, "synthetic-secret");
  });

  it.each(["vie-fragrance", "vie-fragrance/profiles/user-2", "", `${folder}/../user-2`])("rejects another folder: %s", async (clientFolder) => {
    expect((await POST(request({ timestamp, folder: clientFolder }))).status).toBe(403);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it.each(["../user-2/avatar", "other", "user-2/avatar"])("rejects another public id: %s", async (public_id) => {
    expect((await POST(request({ timestamp, folder, public_id }))).status).toBe(403);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it.each(["upload_preset", "eager", "notification_url", "callback", "asset_folder", "type", "overwrite", "transformation"])("rejects the unapproved parameter %s for both roles", async (key) => {
    for (const role of ["user", "admin"]) {
      mocks.auth.mockResolvedValue({ user: { id: "user-1", role } });
      expect((await POST(request({ timestamp, [key]: "untrusted" }))).status).toBe(400);
    }
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("only allows admin crop coordinates on the legacy path", async () => {
    expect((await POST(request({ timestamp, custom_coordinates: "1,2,300,400" }))).status).toBe(400);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it.each([undefined, "vie-fragrance"])("preserves admin legacy uploads (folder=%s)", async (clientFolder) => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "admin" } });
    const params = { timestamp, source: "uw", ...(clientFolder ? { folder: clientFolder } : {}) };
    expect((await POST(request(params))).status).toBe(200);
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith(params, "synthetic-secret");
  });

  it("uses the admin signing path for an owner", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "owner" } });
    const params = { timestamp, folder: "vie-fragrance", source: "uw", custom_coordinates: "1,2,300,400" };

    expect((await POST(request(params))).status).toBe(200);
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith(params, "synthetic-secret");
  });

  it("preserves the cropped article upload", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "admin" } });
    const params = { timestamp, folder: "vie-fragrance", source: "uw", custom_coordinates: "1,2,300,400" };
    expect((await POST(request(params))).status).toBe(200);
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith(params, "synthetic-secret");
  });

    it("rejects the retired admin folder name", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "admin" } });
    expect((await POST(request({ timestamp, folder: "fanatic-fragrance" }))).status).toBe(403);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("limits admin profile uploads to the admin's own avatar", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "admin" } });
    expect((await POST(request({ timestamp, folder, public_id: "avatar" }))).status).toBe(200);
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith({ timestamp, folder, public_id: "avatar" }, "synthetic-secret");
    mocks.sign.mockClear();
    expect((await POST(request({ timestamp, folder: "vie-fragrance/profiles/user-2" }))).status).toBe(403);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it.each([null, [], {}, { timestamp: "bad" }, { timestamp: timestamp - 301 }, { timestamp: timestamp + 301 }, { timestamp, source: "other" }, { timestamp, folder: 123 }])("rejects malformed or expired parameters: %j", async (params) => {
    expect((await POST(request(params))).status).toBe(400);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON", async () => {
    const req = new NextRequest("http://localhost/api/sign-cloudinary-params", { method: "POST", body: "{" });
    expect((await POST(req)).status).toBe(400);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("rejects a cross-origin request before signing", async () => {
    expect((await POST(request({ timestamp }, "https://other.test"))).status).toBe(403);
    expect(mocks.sign).not.toHaveBeenCalled();
    expect(mocks.limited).not.toHaveBeenCalled();
  });

  it("returns 429 when rate limited", async () => {
    mocks.limited.mockResolvedValue(true);
    expect((await POST(request({ timestamp }))).status).toBe(429);
    expect(mocks.sign).not.toHaveBeenCalled();
    expect(mocks.increment).not.toHaveBeenCalled();
  });

  it("returns 500 if the limiter fails", async () => {
    mocks.limited.mockRejectedValue(new Error("synthetic store failure"));
    expect((await POST(request({ timestamp }))).status).toBe(500);
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it("returns a generic 500 if signing fails", async () => {
    mocks.sign.mockImplementationOnce(() => { throw new Error("synthetic-secret"); });
    const res = await POST(request({ timestamp }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("synthetic-secret");
  });

  it("fails closed when the cloud name is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "");
    expect((await POST(request({ timestamp }))).status).toBe(500);
    expect(mocks.sign).not.toHaveBeenCalled();
  });
});
