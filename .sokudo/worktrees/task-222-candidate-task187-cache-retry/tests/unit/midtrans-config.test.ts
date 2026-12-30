import { describe, it, expect, afterEach, vi } from "vitest";

describe("isMidtransConfigured", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("false bila key kosong, spasi, atau tidak diset", async () => {
    const { isMidtransConfigured } = await import("@/lib/midtrans-service");

    vi.stubEnv("MIDTRANS_SERVER_KEY", "");
    expect(isMidtransConfigured()).toBe(false);

    vi.stubEnv("MIDTRANS_SERVER_KEY", "   ");
    expect(isMidtransConfigured()).toBe(false);

    vi.stubEnv("MIDTRANS_SERVER_KEY", undefined as unknown as string);
    delete process.env.MIDTRANS_SERVER_KEY;
    expect(isMidtransConfigured()).toBe(false);
  });

  it("true bila key terisi (trim tidak mengosongkan)", async () => {
    const { isMidtransConfigured } = await import("@/lib/midtrans-service");

    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-abc-123");
    expect(isMidtransConfigured()).toBe(true);
  });
});
