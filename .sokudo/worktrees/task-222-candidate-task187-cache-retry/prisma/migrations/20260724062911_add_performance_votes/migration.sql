/*
  Warnings:

  - You are about to drop the column `performanceLongevity` on the `parfums` table. All the data in the column will be lost.
  - You are about to drop the column `performanceProjection` on the `parfums` table. All the data in the column will be lost.
  - You are about to drop the column `performanceSillage` on the `parfums` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "parfums" DROP COLUMN "performanceLongevity",
DROP COLUMN "performanceProjection",
DROP COLUMN "performanceSillage";

-- CreateTable
CREATE TABLE "performance_votes" (
    "id" TEXT NOT NULL,
    "parfumId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "longevity" INTEGER NOT NULL,
    "sillage" INTEGER NOT NULL,
    "projection" INTEGER NOT NULL,
    "isSeedData" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "performance_votes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "performance_votes_parfumId_userId_key" ON "performance_votes"("parfumId", "userId");

-- AddForeignKey
ALTER TABLE "performance_votes" ADD CONSTRAINT "performance_votes_parfumId_fkey" FOREIGN KEY ("parfumId") REFERENCES "parfums"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "performance_votes" ADD CONSTRAINT "performance_votes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
