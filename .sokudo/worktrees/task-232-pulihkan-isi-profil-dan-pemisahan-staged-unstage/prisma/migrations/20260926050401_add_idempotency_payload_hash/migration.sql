-- AlterTable
ALTER TABLE "idempotency_keys" ADD COLUMN     "payloadHash" TEXT;

-- AlterTable
ALTER TABLE "orders" ALTER COLUMN "snapTokenExpiry" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "idempotencyKeyExpiresAt" SET DATA TYPE TIMESTAMP(3);
