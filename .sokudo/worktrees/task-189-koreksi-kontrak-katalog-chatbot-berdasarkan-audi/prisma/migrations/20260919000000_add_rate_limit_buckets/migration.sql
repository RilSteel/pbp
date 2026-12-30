-- Bucket fixed-window rate limiter Upstash+Postgres (TASK-038.3).
-- Key = `rate:anon:<sha256-hex>:<route>` (hash salted, bukan IP mentah).
-- Upsert kondisional window dilakukan di src/lib/rate-limit.ts:
--   dalam window  → count+1 (window_start tetap)
--   luar window   → reset count=1 + window_start=now
-- Tabel RateLimitEntry lama TIDAK disentuh (masih dipakai limit email login).

CREATE TABLE "rate_limit_buckets" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "window_start" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "rate_limit_buckets_window_start_idx" ON "rate_limit_buckets"("window_start");
