import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function toggleCollection(userId: string, parfumId: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.collection.findUnique({
      where: { userId_parfumId: { userId, parfumId } },
    });

    if (existing) {
      await tx.collection.delete({ where: { id: existing.id } });
      return { added: false };
    }

    try {
      await tx.collection.create({ data: { userId, parfumId } });
      return { added: true };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        await tx.collection.deleteMany({
          where: { userId, parfumId },
        });
        return { added: false };
      }
      throw err;
    }
  });
}

export async function isInCollection(userId: string, parfumId: string): Promise<boolean> {
  const entry = await prisma.collection.findUnique({
    where: { userId_parfumId: { userId, parfumId } },
  });
  return entry !== null;
}

export async function getUserCollections(userId: string) {
  return prisma.collection.findMany({
    where: { userId },
    include: {
      parfum: {
        include: {
          brand: true,
          accords: { orderBy: { order: "asc" }, include: { tag: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
