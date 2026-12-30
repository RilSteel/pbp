-- Unik + anti-spam review (TASK-036): denormalisasi orderId ke Review +
-- triple unik (userId, orderId, parfumId).
--
-- Aman untuk data lama: kolom baru nullable (review lama → orderId NULL,
-- badge verified tidak berubah karena tetap baca orderItemId), dan UNIQUE
-- index Postgres menganggap NULL itu distinct — baris lama tidak mungkin
-- saling melanggar, jadi migrasi tidak gagal walau ada banyak review
-- tanpa pembelian dari user+parfum yang sama.

-- 1. Kolom + FK (SET NULL: order dihapus → review tetap ada sebagai arsip).
ALTER TABLE "reviews" ADD COLUMN "orderId" TEXT;

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 2. Triple unik: satu review per user per order per parfum.
CREATE UNIQUE INDEX "reviews_userId_orderId_parfumId_key"
  ON "reviews"("userId", "orderId", "parfumId");
