import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma } from "@prisma/client";

vi.mock("@/lib/prisma", () => ({
  prisma: { parfum: { update: vi.fn() } },
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { ParfumError, requireWeightGram, updateParfumWeight } from "@/lib/parfum-weight";

const mockUpdate = vi.mocked(prisma.parfum.update);
const mockRevalidate = vi.mocked(revalidateCatalog);

describe("updateParfumWeight", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("50000 lolos dan panggil revalidate sekali", async () => {
    mockUpdate.mockResolvedValue({ id: "p1", weightGram: 50000 } as never);
    const out = await updateParfumWeight("p1", 50000);
    expect((out as { weightGram: number }).weightGram).toBe(50000);
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it('"1000" string ter-coerce jadi angka', async () => {
    mockUpdate.mockResolvedValue({ id: "p1", weightGram: 1000 } as never);
    await updateParfumWeight("p1", "1000");
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "p1" },
      data: { weightGram: 1000 },
    });
  });

  it.each([50001, 0, -1, 1.5, "abc"])("menolak %s dengan ParfumError 400 tanpa sentuh DB", async (v) => {
    await expect(updateParfumWeight("p1", v)).rejects.toMatchObject({
      name: "ParfumError",
      status: 400,
    });
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("P2025 → ParfumError 404 tanpa revalidate", async () => {
    mockUpdate.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("No record", {
        code: "P2025",
        clientVersion: "test",
      }),
    );
    await expect(updateParfumWeight("unknown", 1000)).rejects.toMatchObject({
      message: "Parfum tidak ditemukan.",
      status: 404,
    });
    expect(mockRevalidate).not.toHaveBeenCalled();
  });
});

describe("requireWeightGram", () => {
  it("angka lolos apa adanya", () => {
    expect(requireWeightGram(1000, "p1")).toBe(1000);
  });

  it("null/undefined → 500 generik (tanpa fallback diam)", () => {
    expect(() => requireWeightGram(null, "p1")).toThrow("Gagal memuat data parfum.");
    expect(() => requireWeightGram(undefined, "p1")).toThrow("Gagal memuat data parfum.");
  });
});

describe("kontrak import cache", () => {
  it("implementasi import revalidateCatalog dari src/lib/revalidate.ts", async () => {
    const src = await import("node:fs/promises").then((fs) =>
      fs.readFile("src/lib/parfum-weight.ts", "utf8"),
    );
    expect(src).toContain('from "@/lib/revalidate"');
    expect(ParfumError.prototype).toBeInstanceOf(Error);
  });
});
