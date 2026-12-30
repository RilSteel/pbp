import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUSES } from "@/lib/order-status";
import { isOwnerRole } from "@/lib/roles";

type ReportSession = {
  user?: {
    id?: string | null;
    role?: unknown;
  } | null;
} | null;

export type CollectionReport = {
  brands: Array<{
    brandId: string;
    brandName: string;
    parfumCount: number;
    legacyStock: number;
  }>;
  totals: {
    brandCount: number;
    parfumCount: number;
    legacyStock: number;
  };
  bestSellers: Array<{
    parfumName: string;
    quantity: number;
  }>;
  variantParfumCount: number;
};

export const COLLECTION_REPORT_SALE_STATUSES: OrderStatus[] = ORDER_STATUSES.filter(
  (status) => status !== "PENDING_PAYMENT" && status !== "CANCELLED",
);

export class CollectionReportAccessError extends Error {
  constructor(
    message: string,
    readonly status: 401 | 403,
  ) {
    super(message);
    this.name = "CollectionReportAccessError";
  }
}

function assertOwnerAccess(session: ReportSession): void {
  if (!session?.user?.id) {
    throw new CollectionReportAccessError("Silakan masuk untuk melihat laporan koleksi.", 401);
  }
  if (!isOwnerRole(session.user.role)) {
    throw new CollectionReportAccessError("Hanya Pemilik Toko yang dapat melihat laporan koleksi.", 403);
  }
}

export async function getCollectionReport(session: ReportSession): Promise<CollectionReport> {
  assertOwnerAccess(session);

  const [brandAggregates, bestSellerAggregates, variantParfumCount] = await Promise.all([
    prisma.parfum.groupBy({
      by: ["brandId"],
      _count: { _all: true },
      _sum: { stock: true },
      orderBy: { brandId: "asc" },
    }),
    prisma.orderItem.groupBy({
      by: ["parfumName"],
      where: { order: { status: { in: COLLECTION_REPORT_SALE_STATUSES } } },
      _sum: { quantity: true },
      orderBy: [{ _sum: { quantity: "desc" } }, { parfumName: "asc" }],
      take: 10,
    }),
    prisma.parfum.count({ where: { hasVariants: true } }),
  ]);

  const brandIds = brandAggregates.map((row) => row.brandId);
  const brandMetadata = brandIds.length
    ? await prisma.brand.findMany({
        where: { id: { in: brandIds } },
        select: { id: true, name: true },
      })
    : [];
  const brandNames = new Map(brandMetadata.map((brand) => [brand.id, brand.name]));

  const brands = brandAggregates
    .map((row) => ({
      brandId: row.brandId,
      brandName: brandNames.get(row.brandId) ?? "Brand tidak dikenal",
      parfumCount: row._count._all,
      legacyStock: row._sum.stock ?? 0,
    }))
    .sort((left, right) => left.brandName.localeCompare(right.brandName, "id"));

  return {
    brands,
    totals: {
      brandCount: brands.length,
      parfumCount: brands.reduce((total, brand) => total + brand.parfumCount, 0),
      legacyStock: brands.reduce((total, brand) => total + brand.legacyStock, 0),
    },
    bestSellers: bestSellerAggregates.map((row) => ({
      parfumName: row.parfumName,
      quantity: row._sum.quantity ?? 0,
    })),
    variantParfumCount,
  };
}
