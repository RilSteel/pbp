import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  configured: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/midtrans-service", () => ({ isMidtransConfigured: mocks.configured }));

import { GET } from "@/app/api/payment/config/route";

describe("admin-capable role access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.configured.mockReturnValue(true);
  });

  it.each(["admin", "ADMIN", "owner", "OWNER"])(
    "allows %s to use an existing admin route",
    async (role) => {
      mocks.auth.mockResolvedValue({ user: { id: "staff-1", role } });

      const response = await GET();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ midtransEnabled: true });
      expect(mocks.configured).toHaveBeenCalledOnce();
    },
  );

  it("keeps unknown roles forbidden", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "administrator" } });

    const response = await GET();

    expect(response.status).toBe(403);
    expect(mocks.configured).not.toHaveBeenCalled();
  });
});
