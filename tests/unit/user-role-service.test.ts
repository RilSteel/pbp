import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  queryRaw: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { $transaction: mocks.transaction },
}));

import {
  changeUserRole,
  deleteUserByOwner,
  UserRoleError,
  UserRoleServiceError,
} from "@/lib/user-role-service";

const tx = {
  $queryRaw: mocks.queryRaw,
  user: { update: mocks.update, delete: mocks.remove },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.transaction.mockImplementation(async (callback: (client: typeof tx) => Promise<unknown>) => (
    callback(tx)
  ));
});

describe("changeUserRole", () => {
  it("locks physical users rows and increments sessionVersion in the same transaction", async () => {
    mocks.queryRaw.mockResolvedValue([
      { id: "owner-1", role: "owner" },
      { id: "user-2", role: "user" },
    ]);
    mocks.update.mockResolvedValue({ id: "user-2", name: "Target", email: "target@example.test", role: "admin" });

    const result = await changeUserRole("owner-1", "user-2", "admin");

    expect(result.role).toBe("admin");
    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.transaction.mock.calls[0][1]).toMatchObject({ isolationLevel: "ReadCommitted" });
    const [queryParts, targetId] = mocks.queryRaw.mock.calls[0];
    expect(Array.from(queryParts as TemplateStringsArray).join("?")).toContain('FROM "users"');
    expect(Array.from(queryParts as TemplateStringsArray).join("?")).toContain("FOR UPDATE");
    expect(targetId).toBe("user-2");
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "user-2" },
      data: { role: "admin", sessionVersion: { increment: 1 } },
      select: { id: true, name: true, email: true, role: true },
    });
  });

  it("rejects changing the actor's own role inside the transaction", async () => {
    await expect(changeUserRole("owner-1", "owner-1", "admin")).rejects.toMatchObject({
      status: 409,
      message: "Anda tidak dapat mengubah role akun sendiri.",
    });
    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.queryRaw).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects demoting the last owner", async () => {
    mocks.queryRaw.mockResolvedValue([{ id: "owner-2", role: "OWNER" }]);

    await expect(changeUserRole("owner-1", "owner-2", "user")).rejects.toMatchObject({
      status: 409,
      message: "Owner terakhir tidak dapat diturunkan.",
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("returns not found when the locked target row does not exist", async () => {
    mocks.queryRaw.mockResolvedValue([{ id: "owner-1", role: "owner" }]);

    await expect(changeUserRole("owner-1", "missing", "user")).rejects.toMatchObject({ status: 404 });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("wraps transaction failures without claiming database rollback proof", async () => {
    mocks.queryRaw.mockResolvedValue([
      { id: "owner-1", role: "owner" },
      { id: "user-2", role: "user" },
    ]);
    mocks.update.mockRejectedValue(new Error("synthetic transaction failure"));

    await expect(changeUserRole("owner-1", "user-2", "owner")).rejects.toBeInstanceOf(UserRoleServiceError);
    await expect(changeUserRole("owner-1", "owner-1", "user")).rejects.toBeInstanceOf(UserRoleError);
  });
});

describe("deleteUserByOwner", () => {
  it("rejects deleting the actor or the last owner", async () => {
    await expect(deleteUserByOwner("owner-1", "owner-1")).rejects.toMatchObject({ status: 409 });

    mocks.queryRaw.mockResolvedValueOnce([{ id: "owner-2", role: "owner" }]);
    await expect(deleteUserByOwner("owner-1", "owner-2")).rejects.toMatchObject({ status: 409 });
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("deletes a non-owner only after the locked lookup", async () => {
    mocks.queryRaw.mockResolvedValue([
      { id: "owner-1", role: "owner" },
      { id: "user-2", role: "user" },
    ]);
    mocks.remove.mockResolvedValue({ id: "user-2" });

    await deleteUserByOwner("owner-1", "user-2");

    expect(mocks.queryRaw.mock.invocationCallOrder[0]).toBeLessThan(mocks.remove.mock.invocationCallOrder[0]);
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith({ where: { id: "user-2" } });
  });
});
