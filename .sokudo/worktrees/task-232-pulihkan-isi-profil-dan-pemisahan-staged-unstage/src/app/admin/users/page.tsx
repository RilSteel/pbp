import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { formatIndonesianDate } from "@/lib/format";
import AdminSearchBar from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";

const PAGE_SIZE = 10;

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function AdminUsersListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q } = sp;

  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const users = await prisma.user.findMany({
    where,
    include: { _count: { select: { reviews: true } } },
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Pengguna
        </h1>
      </div>

      <AdminSearchBar placeholder="Cari nama atau email..." />

      <div className="bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3">Nama</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Review</th>
              <th className="px-5 py-3">Bergabung</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  <Link
                    href={`/user/${u.id}`}
                    className="text-heading font-medium hover:text-primary transition-colors"
                  >
                    {u.name ?? "(tanpa nama)"}
                  </Link>
                </td>
                <td className="px-5 py-3 text-text-muted">{u.email ?? "—"}</td>
                <td className="px-5 py-3">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      u.role === "admin"
                        ? "bg-primary/10 text-primary"
                        : "bg-border/40 text-text-muted"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-5 py-3 text-text-muted">{u._count.reviews}</td>
                <td className="px-5 py-3 text-text-muted text-xs">
                  {formatIndonesianDate(u.createdAt.toISOString())}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                  {q ? "Pengguna dengan nama/email itu gak ketemu." : "Belum ada pengguna."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/users"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
