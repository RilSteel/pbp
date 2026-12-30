import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isOwnerRole } from "@/lib/roles";

export type ManagedUser = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
};

export class UserRoleError extends Error {
  constructor(message: string, readonly status: 404 | 409) {
    super(message);
    this.name = "UserRoleError";
  }
}

export class UserRoleServiceError extends Error {
  constructor(cause: unknown) {
    super("Gagal memproses perubahan akun. Coba lagi.", { cause });
    this.name = "UserRoleServiceError";
  }
}

type LockedUser = ManagedUser;

async function lockOwnersAndTarget(
  tx: Prisma.TransactionClient,
  targetUserId: string,
): Promise<{ target: LockedUser; ownerCount: number }> {
  const lockedUsers = await tx.$queryRaw<LockedUser[]>`
    SELECT "id", "name", "email", "role"
    FROM "users"
    WHERE LOWER("role") = 'owner' OR "id" = ${targetUserId}
    ORDER BY "id"
    FOR UPDATE
  `;
  const target = lockedUsers.find((user) => user.id === targetUserId);
  if (!target) {
    throw new UserRoleError("Pengguna tidak ditemukan.", 404);
  }
  return {
    target,
    ownerCount: lockedUsers.filter((user) => isOwnerRole(user.role)).length,
  };
}

export async function changeUserRole(
  actorUserId: string,
  targetUserId: string,
  role: "user" | "admin" | "owner",
): Promise<ManagedUser> {
  try {
    return await prisma.$transaction(async (tx) => {
      if (actorUserId === targetUserId) {
        throw new UserRoleError("Anda tidak dapat mengubah role akun sendiri.", 409);
      }

      const { target, ownerCount } = await lockOwnersAndTarget(tx, targetUserId);
      if (isOwnerRole(target.role) && !isOwnerRole(role) && ownerCount <= 1) {
        throw new UserRoleError("Owner terakhir tidak dapat diturunkan.", 409);
      }
      if (target.role === role) return target;

      return tx.user.update({
        where: { id: targetUserId },
        data: { role, sessionVersion: { increment: 1 } },
        select: { id: true, name: true, email: true, role: true },
      });
    }, { isolationLevel: "ReadCommitted", maxWait: 5_000, timeout: 10_000 });
  } catch (error) {
    if (error instanceof UserRoleError) throw error;
    throw new UserRoleServiceError(error);
  }
}

export async function deleteUserByOwner(actorUserId: string, targetUserId: string): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      if (actorUserId === targetUserId) {
        throw new UserRoleError("Anda tidak dapat menghapus akun sendiri.", 409);
      }

      const { target, ownerCount } = await lockOwnersAndTarget(tx, targetUserId);
      if (isOwnerRole(target.role) && ownerCount <= 1) {
        throw new UserRoleError("Owner terakhir tidak dapat dihapus.", 409);
      }
      await tx.user.delete({ where: { id: targetUserId } });
    }, { isolationLevel: "ReadCommitted", maxWait: 5_000, timeout: 10_000 });
  } catch (error) {
    if (error instanceof UserRoleError) throw error;
    throw new UserRoleServiceError(error);
  }
}
