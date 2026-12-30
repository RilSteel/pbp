-- CreateEnum
CREATE TYPE "OrderChannel" AS ENUM ('ONLINE', 'POS');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "channel" "OrderChannel" NOT NULL DEFAULT 'ONLINE',
ADD COLUMN     "processedByUserId" TEXT,
ALTER COLUMN "userId" DROP NOT NULL,
ALTER COLUMN "recipientName" DROP NOT NULL,
ALTER COLUMN "recipientPhone" DROP NOT NULL,
ALTER COLUMN "fullAddress" DROP NOT NULL,
ALTER COLUMN "provinceName" DROP NOT NULL,
ALTER COLUMN "cityName" DROP NOT NULL,
ALTER COLUMN "districtName" DROP NOT NULL,
ALTER COLUMN "postalCode" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_processedByUserId_fkey" FOREIGN KEY ("processedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
