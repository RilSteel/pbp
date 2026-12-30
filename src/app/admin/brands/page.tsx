import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import DeleteButton from "@/components/admin/DeleteButton";
import AdminSearchBar from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";
import Button from "@/components/ui/Button";

const PAGE_SIZE = 10;

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function AdminBrandsListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q } = sp;

  const where: Prisma.BrandWhereInput = q
    ? { name: { contains: q, mode: "insensitive" } }
    : {};

  const total = await prisma.brand.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const brands = await prisma.brand.findMany({
    where,
    include: { _count: { select: { parfums: true } } },
    orderBy: { name: "asc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Brand
        </h1>
        <Button variant="primary" asChild className="px-5 py-2.5 text-xs">
          <Link href="/admin/brands/new">+ Tambah Brand</Link>
        </Button>
      </div>

      <AdminSearchBar placeholder="Cari brand..." />

<ul className="space-y-3 md:hidden">
  {brands.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">
      {q ? "Brand dengan nama itu gak ketemu." : "Belum ada brand."}
    </li>
  )}
  {brands.map((b) => (
    <li key={b.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="min-w-0">
        <p className="font-medium text-heading break-words">{b.name}</p>
        <p className="text-xs text-text-muted break-all">{b.slug} · {b._count.parfums} parfum</p>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
        <Link href={`/admin/brands/${b.id}`} className="inline-flex items-center px-3 min-h-11 rounded-lg text-xs font-medium text-primary hover:bg-primary/5 transition-colors">Edit</Link>
        <DeleteButton endpoint={`/api/admin/brands/${b.id}`} itemName={b.name} itemType="brand" />
      </div>
    </li>
  ))}
</ul>
      <div className="hidden md:block bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3">Nama</th>
              <th className="px-5 py-3">Slug</th>
              <th className="px-5 py-3">Parfum</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr key={b.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 text-heading font-medium">{b.name}</td>
                <td className="px-5 py-3 text-text-muted text-xs">{b.slug}</td>
                <td className="px-5 py-3 text-text-muted">{b._count.parfums} parfum</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/admin/brands/${b.id}`}
                      className="inline-flex items-center px-3 min-h-[44px] rounded-lg text-xs font-medium text-primary hover:bg-primary/5 hover:underline transition-colors"
                    >
                      Edit
                    </Link>
                    <DeleteButton
                      endpoint={`/api/admin/brands/${b.id}`}
                      itemName={b.name}
                      itemType="brand"
                    />
                  </div>
                </td>
              </tr>
            ))}
            {brands.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                  {q ? "Brand dengan nama itu gak ketemu." : "Belum ada brand."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/brands"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
