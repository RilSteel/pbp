import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import ReviewDeleteButton from "@/components/admin/ReviewDeleteButton";
import AdminSearchBar from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";

const PAGE_SIZE = 10;

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function AdminReviewsListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q } = sp;

  const where: Prisma.ReviewWhereInput = q
    ? { parfum: { name: { contains: q, mode: "insensitive" } } }
    : {};

  const total = await prisma.review.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const reviews = await prisma.review.findMany({
    where,
    select: {
      id: true,
      rating: true,
      text: true,
      createdAt: true,
      helpful: true,
      user: { select: { name: true } },
      parfum: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Reviews
        </h1>
      </div>

      <AdminSearchBar placeholder="Cari berdasarkan nama parfum..." />

      <div className="bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[840px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3">Parfum</th>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Rating</th>
              <th className="px-5 py-3">Review</th>
              <th className="px-5 py-3">Tanggal</th>
              <th className="px-5 py-3">Membantu</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => (
              <tr key={review.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 text-heading font-medium">
                  {review.parfum.name}
                </td>
                <td className="px-5 py-3 text-text-muted">
                  {review.user.name ?? "Pengguna"}
                </td>
                <td className="px-5 py-3 text-text-muted">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </td>
                <td className="px-5 py-3 text-text-muted max-w-xs truncate">
                  {review.text}
                </td>
                <td className="px-5 py-3 text-text-muted text-xs">
                  {review.createdAt.toLocaleDateString("id-ID", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </td>
                <td className="px-5 py-3 text-text-muted text-xs">
                  {review.helpful}
                </td>
                <td className="px-5 py-3 text-right">
                  <ReviewDeleteButton
                    endpoint={`/api/admin/reviews/${review.id}`}
                    itemName={`review oleh ${review.user.name ?? "Pengguna"}`}
                  />
                </td>
              </tr>
            ))}
            {reviews.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-text-muted">
                  {q ? "Review dengan nama parfum itu gak ketemu." : "Belum ada review."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/reviews"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
