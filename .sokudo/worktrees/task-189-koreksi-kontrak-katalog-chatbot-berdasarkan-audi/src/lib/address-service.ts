import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { addressUpdateSchema } from "@/lib/validation";

export class AddressError extends Error {
  constructor(cause: unknown) {
    super("Gagal memproses alamat. Coba lagi.", { cause });
    this.name = "AddressError";
  }
}

export class AddressBusinessError extends Error {
  constructor(message: string, readonly status: 401 | 404 | 409) {
    super(message);
    this.name = "AddressBusinessError";
  }
}

type AddressUpdateInput = z.infer<typeof addressUpdateSchema>;

export type AddressDTO = {
  id: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  detailAddress: string;
  destinationId: string | null;
  provinceCity: string;
  provinceName: string;
  cityName: string;
  districtName: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

const addressSelect = {
  id: true,
  label: true,
  recipientName: true,
  recipientPhone: true,
  detailAddress: true,
  destinationId: true,
  provinceCity: true,
  provinceName: true,
  cityName: true,
  districtName: true,
  postalCode: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} as const;

type AddressRow = Prisma.AddressGetPayload<{ select: typeof addressSelect }>;
type AddressReader = Pick<Prisma.TransactionClient, "address">;

async function listUserAddresses(db: AddressReader, userId: string): Promise<AddressDTO[]> {
  const addresses = await db.address.findMany({
    where: { userId },
    select: addressSelect,
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }, { id: "asc" }],
  });

  return addresses.map((address: AddressRow) => ({
    id: address.id,
    label: address.label,
    recipientName: address.recipientName,
    recipientPhone: address.recipientPhone,
    detailAddress: address.detailAddress,
    destinationId: address.destinationId,
    provinceCity: address.provinceCity,
    provinceName: address.provinceName,
    cityName: address.cityName,
    districtName: address.districtName,
    postalCode: address.postalCode,
    isDefault: address.isDefault,
    createdAt: address.createdAt.toISOString(),
    updatedAt: address.updatedAt.toISOString(),
  }));
}

export async function getUserAddresses(userId: string): Promise<AddressDTO[]> {
  try {
    return await listUserAddresses(prisma, userId);
  } catch (error) {
    throw new AddressError(error);
  }
}

export async function createUserAddress(
  userId: string,
  input: {
    label: string;
    recipientName: string;
    recipientPhone: string;
    detailAddress: string;
    provinceName: string;
    cityName: string;
    districtName: string;
    postalCode: string;
    destinationId: string | null;
  }
): Promise<AddressDTO[]> {
  try {
    return await prisma.$transaction(async (tx) => {
      const owner = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE
      `;
      if (owner.length === 0) {
        throw new AddressBusinessError("Harus login dulu.", 401);
      }

      const count = await tx.address.count({ where: { userId } });
      if (count >= 3) {
        throw new AddressBusinessError("Maksimal 3 alamat per pengguna.", 409);
      }

      await tx.address.create({
        data: {
          userId,
          label: input.label,
          recipientName: input.recipientName,
          recipientPhone: input.recipientPhone,
          detailAddress: input.detailAddress,
          provinceName: input.provinceName,
          cityName: input.cityName,
          districtName: input.districtName,
          postalCode: input.postalCode,
          destinationId: input.destinationId,
          provinceCity: `${input.cityName}, ${input.provinceName}`,
          isDefault: count === 0,
        },
      });

      return listUserAddresses(tx, userId);
    });
  } catch (error) {
    if (error instanceof AddressBusinessError) throw error;
    throw new AddressError(error);
  }
}

export async function updateUserAddress(
  userId: string,
  id: string,
  input: AddressUpdateInput
): Promise<AddressDTO[]> {
  try {
    return await prisma.$transaction(async (tx) => {
      const owner = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE
      `;
      if (owner.length === 0) {
        throw new AddressBusinessError("Harus login dulu.", 401);
      }

      const existing = await tx.address.findFirst({ where: { id, userId }, select: { id: true } });
      if (!existing) {
        throw new AddressBusinessError("Alamat tidak ditemukan.", 404);
      }

      const data: Prisma.AddressUpdateManyMutationInput = {};
      if (input.label !== undefined) data.label = input.label;
      if (input.recipientName !== undefined) data.recipientName = input.recipientName;
      if (input.recipientPhone !== undefined) data.recipientPhone = input.recipientPhone;
      if (input.detailAddress !== undefined) data.detailAddress = input.detailAddress;
      if (input.provinceName !== undefined) {
        data.provinceName = input.provinceName;
        data.cityName = input.cityName;
        data.districtName = input.districtName;
        data.postalCode = input.postalCode;
        data.destinationId = input.destinationId;
        data.provinceCity = `${input.cityName}, ${input.provinceName}`;
      }

      const updated = await tx.address.updateMany({ where: { id, userId }, data });
      if (updated.count !== 1) {
        throw new AddressBusinessError("Alamat tidak ditemukan.", 404);
      }

      return listUserAddresses(tx, userId);
    });
  } catch (error) {
    if (error instanceof AddressBusinessError) throw error;
    throw new AddressError(error);
  }
}

export async function setDefaultUserAddress(
  userId: string,
  id: string
): Promise<{ addresses: AddressDTO[]; changed: boolean }> {
  try {
    return await prisma.$transaction(async (tx) => {
      const owner = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE
      `;
      if (owner.length === 0) {
        throw new AddressBusinessError("Harus login dulu.", 401);
      }

      const target = await tx.address.findFirst({
        where: { id, userId },
        select: { isDefault: true },
      });
      if (!target) {
        throw new AddressBusinessError("Alamat tidak ditemukan.", 404);
      }

      if (target.isDefault) {
        return { addresses: await listUserAddresses(tx, userId), changed: false };
      }

      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      const updated = await tx.address.updateMany({
        where: { id, userId, isDefault: false },
        data: { isDefault: true },
      });
      if (updated.count !== 1) {
        throw new AddressBusinessError("Alamat tidak ditemukan.", 404);
      }

      return { addresses: await listUserAddresses(tx, userId), changed: true };
    });
  } catch (error) {
    if (error instanceof AddressBusinessError) throw error;
    throw new AddressError(error);
  }
}

export async function deleteUserAddress(userId: string, id: string): Promise<AddressDTO[]> {
  try {
    return await prisma.$transaction(async (tx) => {
      const owner = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE
      `;
      if (owner.length === 0) {
        throw new AddressBusinessError("Harus login dulu.", 401);
      }

      const target = await tx.address.findFirst({
        where: { id, userId },
        select: { isDefault: true },
      });
      if (!target) {
        throw new AddressBusinessError("Alamat tidak ditemukan.", 404);
      }

      const deleted = await tx.address.deleteMany({ where: { id, userId } });
      if (deleted.count !== 1) {
        throw new AddressBusinessError("Alamat tidak ditemukan.", 404);
      }

      if (target.isDefault) {
        const replacement = await tx.address.findFirst({
          where: { userId },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: { id: true },
        });
        if (replacement) {
          const promoted = await tx.address.updateMany({
            where: { id: replacement.id, userId },
            data: { isDefault: true },
          });
          if (promoted.count !== 1) {
            throw new Error("Gagal memilih pengganti alamat default.");
          }
        }
      }

      return listUserAddresses(tx, userId);
    });
  } catch (error) {
    if (error instanceof AddressBusinessError) throw error;
    throw new AddressError(error);
  }
}
