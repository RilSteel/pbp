import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { sameOriginGuard } from "@/lib/csrf";
import { createLogger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/roles";

const logger = createLogger("api/admin/kasir/transaksi");
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

function jakartaDayStart(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1) return null;
  const utc = new Date(0);
  utc.setUTCFullYear(year, month - 1, day);
  utc.setUTCHours(0, 0, 0, 0);
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) return null;

  return new Date(utc.getTime() - JAKARTA_OFFSET_MS);
}

const dateFilterSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => jakartaDayStart(value) !== null)
  .optional();
const positiveIntegerSchema = z.string()
  .regex(/^\d+$/)
  .transform(Number)
  .refine((value) => Number.isSafeInteger(value) && value > 0);
const querySchema = z.object({
  dateFrom: dateFilterSchema,
  dateTo: dateFilterSchema,
  paymentMethod: z.enum(["cash", "midtrans", "qris", "bank_transfer"]).optional(),
  page: positiveIntegerSchema.default(1),
  pageSize: positiveIntegerSchema.default(DEFAULT_PAGE_SIZE),
}).refine(({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo);

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
    }

    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;
    if (!isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Cuma admin yang bisa melihat transaksi kasir." }, { status: 403 });
    }

    const params = request.nextUrl.searchParams;
    const parsed = querySchema.safeParse({
      dateFrom: params.get("dateFrom") || undefined,
      dateTo: params.get("dateTo") || undefined,
      paymentMethod: params.get("paymentMethod") || undefined,
      page: params.get("page") || undefined,
      pageSize: params.get("pageSize") || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Filter transaksi tidak valid." }, { status: 400 });
    }
    const { dateFrom, dateTo, paymentMethod, page, pageSize: requestedPageSize } = parsed.data;
    const from = dateFrom ? jakartaDayStart(dateFrom) : null;
    const to = dateTo ? jakartaDayStart(dateTo) : null;

    const pageSize = Math.min(requestedPageSize, MAX_PAGE_SIZE);
    const skip = (page - 1) * pageSize;
    if (!Number.isSafeInteger(skip) || skip > 2_147_483_647) {
      return NextResponse.json({ error: "Halaman tidak valid." }, { status: 400 });
    }

    const where: Prisma.OrderWhereInput = {
      channel: "POS",
      ...(paymentMethod ? { paymentMethod } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lt: new Date(to.getTime() + 24 * 60 * 60 * 1000) } : {}),
            },
          }
        : {}),
    };

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take: pageSize,
        select: {
          id: true,
          createdAt: true,
          paymentMethod: true,
          status: true,
          total: true,
          items: { select: { id: true, parfumName: true, quantity: true, priceAtOrder: true } },
          processedBy: { select: { id: true, name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      items: orders.map(({ processedBy, ...order }) => ({ ...order, kasir: processedBy })),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    logger.error("Gagal membaca riwayat transaksi kasir", { error });
    return NextResponse.json({ error: "Gagal membaca riwayat transaksi." }, { status: 500 });
  }
}
