import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(), updateMany: vi.fn(), compare: vi.fn(), hash: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.findUnique, updateMany: mocks.updateMany } } }));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare, hash: mocks.hash } }));

import { changeOwnPassword, PasswordChangeError } from "@/lib/profile-password-service";

const input = { currentPassword: " old fixture ", newPassword: " new fixture " };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.findUnique.mockResolvedValue({ passwordHash: "stored-fixture", sessionVersion: 4 });
  mocks.compare.mockResolvedValue(true);
  mocks.hash.mockResolvedValue("new-hash-fixture");
  mocks.updateMany.mockResolvedValue({ count: 1 });
});

describe("T4 password service (Prisma and bcrypt mocked)", () => {
  it("changes only the supplied owner's credentials with untrimmed passwords and cost 12", async () => {
    expect(await changeOwnPassword("session-owner", input)).toBeUndefined();
    expect(mocks.findUnique).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session-owner" }, select: { passwordHash: true, sessionVersion: true },
    });
    expect(mocks.compare).toHaveBeenCalledExactlyOnceWith(input.currentPassword, "stored-fixture");
    expect(mocks.hash).toHaveBeenCalledExactlyOnceWith(input.newPassword, 12);
    expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session-owner", passwordHash: "stored-fixture", sessionVersion: 4 },
      data: { passwordHash: "new-hash-fixture", sessionVersion: { increment: 1 } },
    });
  });

  it.each([
    [null, "Akun tidak ditemukan. Silakan masuk kembali.", 401],
    [{ passwordHash: null, sessionVersion: 0 }, "Akun ini belum memiliki password. Password tidak dapat diubah melalui fitur ini.", 400],
    [{ passwordHash: "", sessionVersion: 0 }, "Akun ini belum memiliki password. Password tidak dapat diubah melalui fitur ini.", 400],
  ])("rejects an unavailable credential record %j with a domain error and no writes", async (user, message, status) => {
    mocks.findUnique.mockResolvedValue(user);
    const error = await changeOwnPassword("session-owner", input).catch((error: unknown) => error);
    expect(error).toBeInstanceOf(PasswordChangeError);
    expect(error).toMatchObject({ name: "PasswordChangeError", message, status });
    expect(mocks.compare).not.toHaveBeenCalled();
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("rejects a wrong password with a domain error before hashing or writing", async () => {
    mocks.compare.mockResolvedValue(false);
    await expect(changeOwnPassword("session-owner", input)).rejects.toMatchObject({
      name: "PasswordChangeError", message: "Password lama salah.", status: 400,
    });
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("reports a concurrent change without an unconditional retry", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await expect(changeOwnPassword("session-owner", input)).rejects.toMatchObject({
      name: "PasswordChangeError", status: 409,
      message: "Password telah berubah. Silakan masuk kembali dan coba lagi.",
    });
    expect(mocks.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.updateMany.mock.calls[0][0].where).toEqual({
      id: "session-owner", passwordHash: "stored-fixture", sessionVersion: 4,
    });
  });

  it.each(["findUnique", "compare", "hash", "updateMany"] as const)("propagates unexpected %s failures unchanged", async (method) => {
    const error = new Error("synthetic failure");
    mocks[method].mockRejectedValueOnce(error);
    await expect(changeOwnPassword("session-owner", input)).rejects.toBe(error);
    if (method !== "updateMany") expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
