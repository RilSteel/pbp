import { unstable_cache } from "next/cache";


export const CATALOG_TAG = "catalog";

const DEFAULT_TTL_SECONDS = 60;

export function catalogCache<T>(
  key: string,
  fn: () => Promise<T>,
  ttl = DEFAULT_TTL_SECONDS
): () => Promise<T> {
  return unstable_cache(fn, [CATALOG_TAG, key], {
    tags: [CATALOG_TAG],
    revalidate: ttl,
  });
}