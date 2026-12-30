import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { GET } from "@/app/api/payment/config/route";
import { auth } from "@/auth";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

const mockAuth = vi.mocked(auth);

describe("GET /api/payment/config", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("401 tanpa sesi", async () => {
    mockAuth.mockResolvedValue(null as never);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("403 bila role bukan admin", async () => {
    mockAuth.mockResolvedValue({ user: { id: "u1", role: "user" } } as never);
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("200 { midtransEnabled: false } bila key kosong + no-store, tanpa bocor key", async () => {
    mockAuth.mockResolvedValue({ user: { id: "a1", role: "admin" } } as never);
    vi.stubEnv("MIDTRANS_SERVER_KEY", "");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ midtransEnabled: false });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(JSON.stringify(body)).not.toContain("key-");
  });

  it("200 { midtransEnabled: true } bila key terisi", async () => {
    mockAuth.mockResolvedValue({ user: { id: "a1", role: "admin" } } as never);
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-abc");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ midtransEnabled: true });
  });
});
