import { prisma } from "@/lib/prisma";

const BASE_URL = "https://www.fhreizfragrance.com";

export const revalidate = 3600;

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const [parfums, artikels, brands, notes] = await Promise.all([
    prisma.parfum.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.artikel.findMany({ select: { slug: true, publishedAt: true } }),
    prisma.brand.findMany({ select: { slug: true } }),
    prisma.note.findMany({ select: { slug: true } }),
  ]);

  const staticPages = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 1,
    },
    {
      url: `${BASE_URL}/parfum`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/artikel`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/koleksi`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    },
  ];

  const parfumPages = parfums.map((p) => ({
    url: `${BASE_URL}/parfum/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const artikelPages = artikels.map((a) => ({
    url: `${BASE_URL}/artikel/${a.slug}`,
    lastModified: a.publishedAt,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const brandPages = brands.map((b) => ({
    url: `${BASE_URL}/brand/${b.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const notePages = notes.map((n) => ({
    url: `${BASE_URL}/notes/${n.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [
    ...staticPages,
    ...parfumPages,
    ...artikelPages,
    ...brandPages,
    ...notePages,
  ];
}
