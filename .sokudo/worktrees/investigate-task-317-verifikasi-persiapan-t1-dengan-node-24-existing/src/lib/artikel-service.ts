
import { prisma } from "@/lib/prisma";
import { ArtikelBlockType, type Artikel, type Prisma } from "@prisma/client";
import type {
  ArtikelContentBlockDTO,
  ArtikelDetailResponse,
  ArtikelListItem,
  ArtikelListResponse,
} from "@/lib/api-types";

const BLOCK_TYPE_LABEL: Record<ArtikelBlockType, ArtikelContentBlockDTO["type"]> = {
  [ArtikelBlockType.PARAGRAPH]: "paragraph",
  [ArtikelBlockType.HEADING]: "heading",
  [ArtikelBlockType.CALLOUT]: "callout",
};

function toListItem(row: Artikel): ArtikelListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tag: row.tag,
    readTime: row.readTime,
    date: row.publishedAt.toISOString(),
    emoji: row.emoji,
    bgGradient: row.bgGradient,
    excerpt: row.excerpt,
    large: row.large,
    views: row.views,
    likes: row.likes,
    imageUrl: row.imageUrl,
  };
}

export function buildArtikelOrderBy(sort: string | null): Prisma.ArtikelOrderByWithRelationInput {
  switch (sort) {
    case "terpopuler":
      return { likes: "desc" };
    case "paling-dibaca":
      return { views: "desc" };
    case "newest":
    default:
      return { publishedAt: "desc" };
  }
}

export type ArtikelListParams = {
  tag?: string | null;
  sort?: string | null;
  page?: number;
  pageSize?: number;
};

export async function getArtikelListDb({
  tag,
  sort,
  page = 1,
  pageSize = 6,
}: ArtikelListParams): Promise<ArtikelListResponse> {
  const where: Prisma.ArtikelWhereInput = tag && tag !== "Semua" ? { tag } : {};

  const [rows, total] = await Promise.all([
    prisma.artikel.findMany({
      where,
      orderBy: buildArtikelOrderBy(sort ?? null),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.artikel.count({ where }),
  ]);

  return {
    items: rows.map(toListItem),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function getArtikelDetailDb(slug: string): Promise<ArtikelDetailResponse | null> {
  const artikel = await prisma.artikel.findUnique({
    where: { slug },
    include: { content: { orderBy: { order: "asc" } } },
  });

  if (!artikel) return null;

  return {
    id: artikel.id,
    slug: artikel.slug,
    title: artikel.title,
    tag: artikel.tag,
    author: artikel.author,
    readTime: artikel.readTime,
    date: artikel.publishedAt.toISOString(),
    emoji: artikel.emoji,
    bgGradient: artikel.bgGradient,
    excerpt: artikel.excerpt,
    large: artikel.large,
    views: artikel.views,
    likes: artikel.likes,
    imageUrl: artikel.imageUrl,
    content: artikel.content.map(
      (block): ArtikelContentBlockDTO => ({
        type: BLOCK_TYPE_LABEL[block.type],
        text: block.text,
      })
    ),
  };
}

export async function getRelatedArtikelDb(
  currentSlug: string,
  tag: string,
  limit = 3
): Promise<ArtikelListItem[]> {
  const sameTag = await prisma.artikel.findMany({
    where: { slug: { not: currentSlug }, tag },
    orderBy: { publishedAt: "desc" },
    take: limit,
  });

  if (sameTag.length >= limit) return sameTag.map(toListItem);

  const rest = await prisma.artikel.findMany({
    where: { slug: { not: currentSlug }, tag: { not: tag } },
    orderBy: { publishedAt: "desc" },
    take: limit - sameTag.length,
  });

  return [...sameTag, ...rest].map(toListItem);
}
