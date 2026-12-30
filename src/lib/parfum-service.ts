
import { prisma } from "@/lib/prisma";
import { NotePosition, type Gender, type Prisma } from "@prisma/client";
import type {
  NoteMini,
  ParfumDetailResponse,
  ParfumListItem,
  ParfumListResponse,
  ParfumReviewDTO,
} from "@/lib/api-types";

const GENDER_LABEL: Record<Gender, ParfumDetailResponse["gender"]> = {
  UNISEX: "Unisex",
  PRIA: "Pria",
  WANITA: "Wanita",
};

type ParfumListRow = Prisma.ParfumGetPayload<{
  include: { brand: true; accords: { include: { tag: true } } };
}>;

function toListItem(row: ParfumListRow): ParfumListItem {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand.name,
    brandSlug: row.brand.slug,
    accord: row.accords.map((a) => a.tag.name).join(" · "),
    rating: row.rating,
    longevity: row.longevityLabel,
    emoji: row.emoji,
    bgGradient: row.bgGradient,
    large: row.large,
    imageUrl: row.imageUrl,
    price: row.price,
    stock: row.stock,
  };
}

export function buildParfumOrderBy(sort: string | null): Prisma.ParfumOrderByWithRelationInput {
  switch (sort) {
    case "rating":
      return { rating: "desc" };
    case "newest":
      return { year: "desc" };
    case "az":
      return { name: "asc" };
    case "popular":
    default:
      return { reviews: { _count: "desc" } };
  }
}

export async function recomputeParfumRating(
  parfumId: string,
  tx: Prisma.TransactionClient = prisma
): Promise<void> {
  const agg = await tx.review.aggregate({
    where: { parfumId },
    _avg: { rating: true },
  });
  await tx.parfum.update({
    where: { id: parfumId },
    data: { rating: agg._avg.rating ?? 0 },
  });
}

export type ParfumListParams = {
  accord?: string | null;
  brand?: string | null;
  brandSlug?: string | null;
  gender?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: string | null;
  page?: number;
  pageSize?: number;
};

export function parsePriceRangeParam(raw: string | null): {
  minPrice: number | null;
  maxPrice: number | null;
} {
  if (!raw) return { minPrice: null, maxPrice: null };
  const [minRaw, maxRaw] = raw.split("-");
  const min = Number(minRaw);
  const max = Number(maxRaw);
  return {
    minPrice: Number.isFinite(min) && minRaw !== "" ? min : null,
    maxPrice: Number.isFinite(max) && maxRaw !== "" ? max : null,
  };
}

export async function getParfumListDb({
  accord,
  brand,
  brandSlug,
  gender,
  minPrice,
  maxPrice,
  sort,
  page = 1,
  pageSize = 8,
}: ParfumListParams): Promise<ParfumListResponse> {
  const where: Prisma.ParfumWhereInput = {};
  if (accord && accord !== "Semua") {
    where.accords = { some: { tag: { name: accord } } };
  }
  if (brand) {
    where.brandId = brand;
  }
  if (brandSlug) {
    where.brand = { slug: brandSlug };
  }
  if (gender && gender !== "Semua") {
    where.gender = gender as Gender;
  }
  if (minPrice != null || maxPrice != null) {
    where.price = {};
    if (minPrice != null) where.price.gte = minPrice;
    if (maxPrice != null) where.price.lte = maxPrice;
  }

  const [rows, total] = await Promise.all([
    prisma.parfum.findMany({
      where,
      orderBy: [buildParfumOrderBy(sort ?? null), { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        brand: true,
        accords: { orderBy: { order: "asc" }, include: { tag: true } },
      },
    }),
    prisma.parfum.count({ where }),
  ]);

  return {
    items: rows.map(toListItem),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function getParfumDetailDb(slug: string): Promise<ParfumDetailResponse | null> {
  const parfumId = await prisma.parfum.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!parfumId) return null;

  const [parfum, perfAgg] = await Promise.all([
    prisma.parfum.findUnique({
      where: { id: parfumId.id },
      include: {
        brand: true,
        accords: { orderBy: { order: "asc" }, include: { tag: true } },
        notes: { include: { note: true } },
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { user: { select: { name: true, image: true } } },
        },
        _count: { select: { reviews: true } },
      },
    }),
    prisma.performanceVote.aggregate({
      where: { parfumId: parfumId.id },
      _avg: { longevity: true, sillage: true, projection: true },
      _count: true,
    }),
  ]);

  if (!parfum) return null;

  const toPercent = (avg: number | null) => (avg === null ? null : Math.round(avg * 20));

  const notesByPosition = (position: NotePosition): NoteMini[] =>
    parfum.notes
      .filter((n) => n.position === position)
      .map((n) => ({ name: n.note.label, emoji: n.note.emoji }));

  const reviews: ParfumReviewDTO[] = parfum.reviews.map((r) => ({
    id: r.id,
    userId: r.userId,
    user: r.user.name ?? "Pengguna",
    avatar: r.user.image ?? (r.user.name ?? "?").charAt(0).toUpperCase(),
    rating: r.rating,
    date: r.createdAt.toISOString(),
    text: r.text,
    helpful: r.helpful,
    verifiedPurchase: r.orderItemId !== null,
  }));

  return {
    id: parfum.id,
    slug: parfum.slug,
    name: parfum.name,
    brand: parfum.brand.name,
    brandSlug: parfum.brand.slug,
    accord: parfum.accords.map((a) => a.tag.name).join(" · "),
    rating: parfum.rating,
    longevity: parfum.longevityLabel,
    emoji: parfum.emoji,
    bgGradient: parfum.bgGradient,
    large: parfum.large,
    imageUrl: parfum.imageUrl,
    year: parfum.year ?? undefined,
    concentration: parfum.concentration,
    totalReviews: parfum._count.reviews,
    sillage: parfum.sillage,
    projection: parfum.projection,
    gender: GENDER_LABEL[parfum.gender],
    description: parfum.description,
    dupeInfo: parfum.dupeInfo ?? undefined,
    price: parfum.price ?? undefined,
    volume: parfum.volume ?? undefined,
    stock: parfum.stock,
    notes: {
      top: notesByPosition(NotePosition.TOP),
      middle: notesByPosition(NotePosition.MIDDLE),
      base: notesByPosition(NotePosition.BASE),
    },
    performance: {
      longevity: toPercent(perfAgg._avg.longevity),
      sillage: toPercent(perfAgg._avg.sillage),
      projection: toPercent(perfAgg._avg.projection),
    },
    totalPerformanceVotes: perfAgg._count,
    reviews,
  };
}

export async function getSimilarParfumDb(
  currentSlug: string,
  accordNames?: string[],
  limit = 3
): Promise<ParfumListItem[]> {
  if (!accordNames) {
    const p = await prisma.parfum.findUnique({
      where: { slug: currentSlug },
      select: { accords: { orderBy: { order: "asc" }, include: { tag: true } } },
    });
    accordNames = p?.accords.map((a) => a.tag.name) ?? [];
  }

  if (accordNames.length === 0) return [];

  const candidates = await prisma.parfum.findMany({
    where: {
      slug: { not: currentSlug },
      accords: { some: { tag: { name: { in: accordNames } } } },
    },
    include: {
      brand: true,
      accords: { orderBy: { order: "asc" }, include: { tag: true } },
    },
    take: 20,
  });

  const ranked = candidates
    .map((p) => ({
      item: p,
      score: p.accords.filter((a) => accordNames.includes(a.tag.name)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => toListItem(entry.item));

  return ranked;
}

export async function searchParfumsDb(q: string): Promise<{ items: ParfumListItem[]; total: number }> {
  if (!q.trim()) return { items: [], total: 0 };
  const where = {
    OR: [
      { name: { contains: q, mode: "insensitive" as const } },
      { brand: { name: { contains: q, mode: "insensitive" as const } } },
      { notes: { some: { note: { label: { contains: q, mode: "insensitive" as const } } } } },
    ],
  };
  const total = await prisma.parfum.count({ where });
  const rows = await prisma.parfum.findMany({
    where,
    include: {
      brand: true,
      accords: { orderBy: { order: "asc" }, include: { tag: true } },
    },
    orderBy: { rating: "desc" },
    take: 20,
  });
  return { items: rows.map(toListItem), total };
}

export async function getParfumByNoteDb(noteLabel: string): Promise<ParfumListItem[]> {
  const rows = await prisma.parfum.findMany({
    where: { notes: { some: { note: { label: noteLabel } } } },
    include: {
      brand: true,
      accords: { orderBy: { order: "asc" }, include: { tag: true } },
    },
  });
  return rows.map(toListItem);
}

