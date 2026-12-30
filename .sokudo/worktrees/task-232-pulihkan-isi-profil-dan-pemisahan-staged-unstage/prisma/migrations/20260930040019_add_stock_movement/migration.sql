-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('SALE', 'CANCEL_RESTORE', 'EXPIRE_RESTORE', 'ADJUSTMENT', 'OPENING_BALANCE', 'PO_RECEIPT');

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL,
    "seq" SERIAL NOT NULL,
    "parfumId" TEXT,
    "parfumName" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "stockAfter" INTEGER NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "reason" TEXT NOT NULL,
    "orderId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stock_movements_seq_key" ON "stock_movements"("seq");

-- CreateIndex
CREATE INDEX "stock_movements_parfumId_seq_idx" ON "stock_movements"("parfumId", "seq");

-- CreateIndex
CREATE INDEX "stock_movements_orderId_idx" ON "stock_movements"("orderId");

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_parfumId_fkey" FOREIGN KEY ("parfumId") REFERENCES "parfums"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill Fase 1: satu baris OPENING_BALANCE per parfum yang sudah ada,
-- agar ledger konsisten sejak detik pertama (SUM(delta) = stock).
-- Parfum stok 0 tetap dibuatkan baris delta 0 (keputusan D5/Q4).
-- `seq` terisi otomatis via SERIAL.
INSERT INTO "stock_movements" ("id", "parfumId", "parfumName", "delta", "stockAfter", "type", "reason", "createdAt")
SELECT gen_random_uuid()::text, "id", "name", "stock", "stock", 'OPENING_BALANCE', 'Saldo awal ledger Fase 1', NOW()
FROM "parfums";
