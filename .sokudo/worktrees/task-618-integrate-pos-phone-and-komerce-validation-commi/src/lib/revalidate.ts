import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/cache";

export function revalidateCatalog(): void {
  revalidatePath("/", "layout");
  revalidateTag(CATALOG_TAG, "max");
}