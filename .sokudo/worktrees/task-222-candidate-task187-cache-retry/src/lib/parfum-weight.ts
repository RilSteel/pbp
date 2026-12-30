import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { createLogger } from "@/lib/logger";

const logger = createLogger("parfum-weight");

export class ParfumError extends Error {
  status: 400 | 404;
  constructor(message: string, status: 400 | 404) {
    super(message);
    this.name = "ParfumError";
    this.status = status;
  }
}

const weightGramSchema = z
  .coerce
  .number({ error: "Berat harus angka." })
  .int({ error: "Berat harus bilangan bulat." })
  .min(1, { error: "Berat minimal 1 gram." })
  .max(50000, { error: "Berat maksimal 50000 gram." });

export function requireWeightGram(
  weightGram: number | null | undefined,
  parfumIdForLog: string,
): number {
  if (weightGram == null) {
    logger.error("weightGram null pasca-migrasi", { parfumId: parfumIdForLog });
    throw new Error("Gagal memuat data parfum.");
  }
  return weightGram;
}

export async function updateParfumWeight(parfumId: string, rawWeight: unknown) {
  const parsed = weightGramSchema.safeParse(rawWeight);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Berat tidak valid.";
    throw new ParfumError(msg, 400);
  }

  try {
    const updated = await prisma.parfum.update({
      where: { id: parfumId },
      data: { weightGram: parsed.data },
    });
    revalidateCatalog();
    return updated;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      throw new ParfumError("Parfum tidak ditemukan.", 404);
    }
    throw err;
  }
}
