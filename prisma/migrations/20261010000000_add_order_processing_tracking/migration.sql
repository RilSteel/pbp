-- Status baru "Diproses" (PROCESSING) di antara PAID dan SHIPPED, plus kolom
-- timeline dan nomor resi. ADD VALUE tidak dipakai di migrasi yang sama.
ALTER TYPE "order_status" ADD VALUE IF NOT EXISTS 'PROCESSING' BEFORE 'SHIPPED';

ALTER TABLE "orders"
  ADD COLUMN "processingAt" TIMESTAMP(3),
  ADD COLUMN "completedAt" TIMESTAMP(3),
  ADD COLUMN "trackingNumber" TEXT;
