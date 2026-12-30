import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import AdminSearchBar from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";
import AdminUserRoleTable from "@/components/admin/AdminUserRoleTable";
import { auth } from "@/auth";
import { isOwnerRole } from "@/lib/roles";

const PAGE_SIZE = 10;

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export const dynamic = "force-dynamic";

export default async function AdminUsersListPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/admin/users");
  }
  if (!isOwnerRole(session.user.role)) {
    redirect("/admin");
  }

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

  const rows = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    reviewCount: user._count.reviews,
    createdAt: user.createdAt.toISOString(),
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Pengguna
        </h1>
      </div>

      <AdminSearchBar placeholder="Cari nama atau email..." />

      <AdminUserRoleTable users={rows} currentUserId={session.user.id} query={q ?? ""} />

      <AdminPagination
        basePath="/admin/users"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
