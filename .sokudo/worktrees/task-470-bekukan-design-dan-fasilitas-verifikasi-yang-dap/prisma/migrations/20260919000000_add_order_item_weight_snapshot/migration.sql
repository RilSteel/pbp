-- Snapshot berat per item order (gram) — dibekukan saat checkout agar
-- perubahan berat katalog tidak mengubah dasar hitung ongkir order yang
-- sudah dibuat (weightGrams = SUM(snapshot x qty)).
--
-- 2-phase: (A) migrasi ini tambah-nullable + backfill idempoten, (B) kode
-- baru selalu menulis snapshot non-null untuk order baru. Pengetatan
-- NOT NULL = follow-up setelah semua baris lama terisi (jangan kunci
-- sekarang — baris yatim parfumId NULL tidak punya sumber backfill).
--
-- Rollback manual:
--   ALTER TABLE "order_items" DROP CONSTRAINT IF EXISTS "OrderItem_weightGramsSnapshot_check";
--   ALTER TABLE "order_items" DROP COLUMN IF EXISTS "weightGramsSnapshot";

SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

-- 1. Tambah nullable dulu (tanpa lock lama di tabel besar).
ALTER TABLE "order_items" ADD COLUMN "weightGramsSnapshot" INTEGER;

-- 2. Backfill idempoten dari berat live katalog. Re-run = 0 rows.
--    Baris yatim (parfumId NULL / parfum sudah dihapus) sengaja dibiarkan
--    NULL — diisi lazy saat dibaca (lihat ensureOrderItemWeightSnapshots).
UPDATE "order_items" AS oi
SET "weightGramsSnapshot" = p."weightGram"
FROM "parfums" AS p
WHERE oi."weightGramsSnapshot" IS NULL AND oi."parfumId" = p.id;

-- 3. Named CHECK 1–50000 (batas Komerce), via DO-block biar re-runnable.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'OrderItem_weightGramsSnapshot_check'
  ) THEN
    ALTER TABLE "order_items"
      ADD CONSTRAINT "OrderItem_weightGramsSnapshot_check" CHECK ("weightGramsSnapshot" BETWEEN 1 AND 50000);
  END IF;
END $$;
