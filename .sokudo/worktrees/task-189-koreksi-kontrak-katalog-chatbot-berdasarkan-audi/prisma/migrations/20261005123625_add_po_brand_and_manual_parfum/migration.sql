-- AlterTable
ALTER TABLE "purchase_order_items" ADD COLUMN     "brandId" TEXT,
ADD COLUMN     "brandName" TEXT;

-- AddForeignKey
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;
