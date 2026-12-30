import type { Gender } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isOwnerRole } from "@/lib/roles";

type ReportSession = {
  user?: {
    id?: string | null;
    role?: unknown;
  } | null;
} | null;

export const CATALOG_REPORT_PAGE_SIZE = 50;

export type CatalogReport = {
  items: Array<{
    id: string;
    name: string;
    brandName: string;
    gender: Gender;
    volume: number | null;
    price: number | null;
    stock: number;
  }>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export class CatalogReportAccessError extends Error {
  constructor(
    message: string,
    readonly status: 401 | 403,
  ) {
    super(message);
    this.name = "CatalogReportAccessError";
  }
}

function assertOwnerAccess(session: ReportSession): void {
  if (!session?.user?.id) {
    throw new CatalogReportAccessError("Silakan masuk untuk melihat laporan katalog.", 401);
  }
  if (!isOwnerRole(session.user.role)) {
    throw new CatalogReportAccessError("Hanya Pemilik Toko yang dapat melihat laporan katalog.", 403);
  }
}

function normalizePage(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.floor(value));
}

export async function getCatalogReport(session: ReportSession, requestedPage: number): Promise<CatalogReport> {
  assertOwnerAccess(session);

  const total = await prisma.parfum.count();
  const totalPages = Math.max(1, Math.ceil(total / CATALOG_REPORT_PAGE_SIZE));
  const page = Math.min(normalizePage(requestedPage), totalPages);

  const rows = total === 0
    ? []
    : await prisma.parfum.findMany({
        select: {
          id: true,
          name: true,
          gender: true,
          volume: true,
          price: true,
          stock: true,
          brand: { select: { name: true } },
        },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        skip: (page - 1) * CATALOG_REPORT_PAGE_SIZE,
        take: CATALOG_REPORT_PAGE_SIZE,
      });

  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      brandName: row.brand.name,
      gender: row.gender,
      volume: row.volume,
      price: row.price,
      stock: row.stock,
    })),
    page,
    pageSize: CATALOG_REPORT_PAGE_SIZE,
    total,
    totalPages,
  };
}
