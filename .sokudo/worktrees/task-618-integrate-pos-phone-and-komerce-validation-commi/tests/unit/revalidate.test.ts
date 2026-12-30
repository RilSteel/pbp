import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: vi.fn((fn: unknown) => fn),
}));

import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/cache";
import { revalidateCatalog } from "@/lib/revalidate";

const mockRevalidatePath = vi.mocked(revalidatePath);
const mockRevalidateTag = vi.mocked(revalidateTag);

describe("revalidateCatalog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("memanggil revalidateTag(CATALOG_TAG, 'max') — 2 argumen, bukan 1", () => {
    revalidateCatalog();

    expect(mockRevalidateTag).toHaveBeenCalledTimes(1);
    expect(mockRevalidateTag).toHaveBeenCalledWith(CATALOG_TAG, "max");
  });

  it("tetap me-revalidate layout root", () => {
    revalidateCatalog();

    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");
  });
});
