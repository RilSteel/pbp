import { prisma } from "@/lib/prisma";
import { formatIndonesianDate, isSafeImageSrc } from "@/lib/format";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { name: true },
  });
  if (!user) return { title: "Pengguna Tidak Ditemukan" };
  return {
    title: `${user.name} — Fragrance de la Vie`,
    description: `Profil pengguna ${user.name} di Fragrance de la Vie.`,
  };
}

export default async function UserProfilePage({ params }: Props) {
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      image: true,
      bio: true,
      website: true,
      createdAt: true,
      reviews: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          rating: true,
          text: true,
          createdAt: true,
          parfum: { select: { name: true, slug: true } },
        },
      },
    },
  });

  if (!user) notFound();

  const initial = user.name?.charAt(0).toUpperCase() ?? "?";

  return (
    <>
      <main className="pt-20">
        <div className="bg-surface border-b border-border px-8 md:px-12 py-16">
          <div className="max-w-3xl mx-auto flex items-start gap-6">
            <div className="shrink-0">
              {isSafeImageSrc(user.image) ? (
                <Image
                  src={user.image}
                  alt=""
                  width={80}
                  height={80}
                  className="w-20 h-20 rounded-full object-cover"
                />
              ) : (
                <span className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-medium text-primary">
                  {initial}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-cormorant text-4xl font-light text-heading leading-tight mb-1">
                {user.name ?? "Pengguna"}
              </h1>
              {user.bio && (
                <p className="text-sm text-text-muted mb-2">{user.bio}</p>
              )}
              {user.website && (
                <a
                  href={user.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline inline-block mb-2"
                >
                  {user.website}
                </a>
              )}
              <div className="flex items-center gap-4 text-xs text-text-muted">
                <span>Bergabung {formatIndonesianDate(user.createdAt.toISOString())}</span>
                <span>•</span>
                <span>{user.reviews.length} review</span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-8 md:px-12 py-12 max-w-3xl mx-auto">
          <h2 className="font-cormorant text-2xl text-heading mb-6">
            Review Terbaru
          </h2>

          {user.reviews.length > 0 ? (
            <div className="space-y-4">
              {user.reviews.map((r) => (
                <div
                  key={r.id}
                  className="bg-background border border-border rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between mb-2">
                    <Link
                      href={`/parfum/${r.parfum.slug}`}
                      className="text-sm font-medium text-heading hover:text-primary transition-colors"
                    >
                      {r.parfum.name}
                    </Link>
                    <span className="text-xs text-text-muted">
                      {formatIndonesianDate(r.createdAt.toISOString())}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mb-2">
                    {Array.from({ length: 5 }, (_, i) => (
                      <span
                        key={i}
                        className={`text-sm ${i < r.rating ? "text-amber-400" : "text-border"}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-text-muted leading-relaxed line-clamp-3">
                    {r.text}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">Belum ada review.</p>
          )}
        </div>
      </main>
    </>
  );
}
