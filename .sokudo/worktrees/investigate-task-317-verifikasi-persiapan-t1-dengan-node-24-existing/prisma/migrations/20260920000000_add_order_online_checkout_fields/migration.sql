-- Kolom checkout online di Order (batch Wave 3–4, TASK-005/006/007):
--   - courier/service: pilihan terverifikasi server, dibekukan per order
--   - snapToken/snapTokenExpiry: reuse token Midtrans selama belum kedaluwarsa
--   - userEmailSnapshot: penerima email stabil walau user ganti email/dihapus
--   - idempotencyKeyExpiresAt: TTL 24 jam key anti double-submit
--   - FK userId Restrict → SetNull: hapus user tidak menghapus order
-- Semua kolom baru NULLABLE (tambah tanpa lock lama, aman rollback).
--
-- Rollback manual (hanya setelah kode yang baca kolom ini di-revert dulu):
--   ALTER TABLE "orders" DROP COLUMN IF EXISTS "courier";
--   ALTER TABLE "orders" DROP COLUMN IF EXISTS "service";
--   ALTER TABLE "orders" DROP COLUMN IF EXISTS "snapToken";
--   ALTER TABLE "orders" DROP COLUMN IF EXISTS "snapTokenExpiry";
--   ALTER TABLE "orders" DROP COLUMN IF EXISTS "userEmailSnapshot";
--   ALTER TABLE "orders" DROP COLUMN IF EXISTS "idempotencyKeyExpiresAt";

-- Timeout di scope transaksi top-level — SEBELUM ALTER pertama.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

-- 1. Kolom baru (nullable semua — tanpa backfill selain email).
ALTER TABLE "orders" ADD COLUMN "courier" TEXT;
ALTER TABLE "orders" ADD COLUMN "service" TEXT;
ALTER TABLE "orders" ADD COLUMN "snapToken" TEXT;
ALTER TABLE "orders" ADD COLUMN "snapTokenExpiry" TIMESTAMPTZ(6);
ALTER TABLE "orders" ADD COLUMN "userEmailSnapshot" TEXT;
ALTER TABLE "orders" ADD COLUMN "idempotencyKeyExpiresAt" TIMESTAMPTZ(6);

-- 2. Backfill idempoten: snapshot email dari User.email untuk baris lama.
-- Re-run = 0 rows (klausa IS NULL).
UPDATE "orders" SET "userEmailSnapshot" = "users"."email"
FROM "users"
WHERE "orders"."userId" = "users"."id"
  AND "orders"."userEmailSnapshot" IS NULL;

-- 3. FK userId: Restrict → SetNull (nama constraint asli dari migrasi
-- 20260729122727_add_cart_order: "orders_userId_fkey", lowercase).
ALTER TABLE "orders" DROP CONSTRAINT "orders_userId_fkey";
ALTER TABLE "orders" ADD CONSTRAINT "orders_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
