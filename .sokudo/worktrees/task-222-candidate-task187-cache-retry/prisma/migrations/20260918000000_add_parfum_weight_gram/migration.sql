-- Berat paket parfum dalam gram — dipakai hitung ongkir
-- (sum(weightGram * qty), fallback 1000 di kode toleran pra-migrasi).
-- 3-phase deploy: (A) kode toleran sudah live, (B) migrasi off-peak ini,
-- (C) kode strict assert-not-null setelahnya. Rollback DB (NOT NULL →
-- nullable) HANYA setelah redeploy kode toleran dulu (lihat TASK-002).
--
-- Rollback manual (jangan jalanin selagi kode strict live):
--   ALTER TABLE "parfums" DROP CONSTRAINT IF EXISTS "Parfum_weightGram_check";
--   ALTER TABLE "parfums" DROP COLUMN IF EXISTS "weightGram";

-- Timeout di scope transaksi top-level — SEBELUM ALTER pertama dan DI LUAR
-- blok DO (SET LOCAL di dalam DO hanya berlaku di dalam blok itu).
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

-- 1. Tambah nullable dulu (tanpa lock lama di tabel besar).
ALTER TABLE "parfums" ADD COLUMN "weightGram" INTEGER;

-- 2. Backfill idempoten: baris null (data lama) → 1000. Re-run = 0 rows.
UPDATE "parfums" SET "weightGram" = 1000 WHERE "weightGram" IS NULL;

-- 3. Named CHECK 1–50000 (batas Komerce), via DO-block biar re-runnable.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Parfum_weightGram_check'
  ) THEN
    ALTER TABLE "parfums"
      ADD CONSTRAINT "Parfum_weightGram_check" CHECK ("weightGram" BETWEEN 1 AND 50000);
  END IF;
END $$;

-- 4. Kunci: NOT NULL + DEFAULT 1000 (create tanpa weight → 1000).
ALTER TABLE "parfums" ALTER COLUMN "weightGram" SET NOT NULL;
ALTER TABLE "parfums" ALTER COLUMN "weightGram" SET DEFAULT 1000;
