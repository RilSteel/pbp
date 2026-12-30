import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { isSafeImageSrc } from "@/lib/format";
import DeleteButton from "@/components/admin/DeleteButton";
import AdminSearchBar, { AdminFilterSelect } from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";
import Button from "@/components/ui/Button";

const PAGE_SIZE = 10;

function formatPrice(price: number | null): string {
  if (price === null) return "Belum diisi";
  // \u00A0 (non-breaking space) biar "Rp" dan angkanya gak pernah kepisah beda baris
  return `Rp\u00A0${price.toLocaleString("id-ID")}`;
}

type Props = {
  searchParams: Promise<{ q?: string; brand?: string; gender?: string; page?: string }>;
};

export default async function AdminParfumListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q, brand, gender } = sp;

  const where: Prisma.ParfumWhereInput = {
    ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    ...(brand ? { brandId: brand } : {}),
    ...(gender ? { gender: gender as "UNISEX" | "PRIA" | "WANITA" } : {}),
  };

  const total = await prisma.parfum.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const [brands, parfums] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.parfum.findMany({
      where,
      include: { brand: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Parfum
        </h1>
        <Button variant="primary" asChild className="px-5 py-2.5 text-xs">
          <Link href="/admin/parfum/new">+ Tambah Parfum</Link>
        </Button>
      </div>

      <AdminSearchBar placeholder="Cari parfum...">
        <AdminFilterSelect
          name="brand"
          options={brands.map((b) => ({ value: b.id, label: b.name }))}
          placeholder="Semua brand"
        />
        <AdminFilterSelect
          name="gender"
          options={[
            { value: "UNISEX", label: "Unisex" },
            { value: "PRIA", label: "Pria" },
            { value: "WANITA", label: "Wanita" },
          ]}
          placeholder="Semua gender"
        />
      </AdminSearchBar>

<ul className="space-y-3 md:hidden">
  {parfums.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">
      {q || brand || gender ? "Parfum dengan filter ini gak ketemu." : "Belum ada parfum."}
    </li>
  )}
  {parfums.map((p) => (
    <li key={p.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="shrink-0">
          {isSafeImageSrc(p.imageUrl) ? (
            <Image src={p.imageUrl} alt="" width={40} height={40} className="w-10 h-10 rounded-lg object-cover" />
          ) : (
            <span className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-lg">{p.emoji}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-heading break-words">{p.name}</p>
          <p className="text-xs text-text-muted">{p.brand.name} · {p.gender === "UNISEX" ? "Unisex" : p.gender === "PRIA" ? "Pria" : "Wanita"}</p>
          <p className="text-xs text-text-muted">Rating {p.rating.toFixed(1)}</p>
          <p className="text-xs text-text-muted">
            {formatPrice(p.price)} · Stok{" "}
            <span className={p.stock <= 0 ? "font-medium text-danger" : undefined}>{p.stock}</span>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
        <Link href={`/admin/parfum/${p.id}`} className="inline-flex items-center px-3 min-h-11 rounded-lg text-xs font-medium text-primary hover:bg-primary/5 transition-colors">Edit</Link>
        <DeleteButton endpoint={`/api/admin/parfum/${p.id}`} itemName={p.name} itemType="parfum" />
      </div>
    </li>
  ))}
</ul>
      <div className="hidden md:block bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[920px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3">Foto</th>
              <th className="px-5 py-3">Nama</th>
              <th className="px-5 py-3">Brand</th>
              <th className="px-5 py-3">Gender</th>
              <th className="px-5 py-3">Rating</th>
              <th className="px-5 py-3 whitespace-nowrap">Harga</th>
              <th className="px-5 py-3">Stok</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {parfums.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  {isSafeImageSrc(p.imageUrl) ? (
                    <Image src={p.imageUrl} alt="" width={40} height={40} className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <span className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-lg">
                      {p.emoji}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3 text-heading font-medium">{p.name}</td>
                <td className="px-5 py-3 text-text-muted">{p.brand.name}</td>
                <td className="px-5 py-3 text-text-muted text-xs">
                  {p.gender === "UNISEX" ? "Unisex" : p.gender === "PRIA" ? "Pria" : "Wanita"}
                </td>
                <td className="px-5 py-3 text-text-muted">{p.rating.toFixed(1)}</td>
                <td className="px-5 py-3 text-text-muted whitespace-nowrap tabular-nums">{formatPrice(p.price)}</td>
                <td className={`px-5 py-3 ${p.stock <= 0 ? "font-medium text-danger" : "text-text-muted"}`}>
                  {p.stock}
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/admin/parfum/${p.id}`}
                      className="inline-flex items-center px-3 min-h-[44px] rounded-lg text-xs font-medium text-primary hover:bg-primary/5 hover:underline transition-colors"
                    >
                      Edit
                    </Link>
                    <DeleteButton
                      endpoint={`/api/admin/parfum/${p.id}`}
                      itemName={p.name}
                      itemType="parfum"
                    />
                  </div>
                </td>
              </tr>
            ))}
            {parfums.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-text-muted">
                  {q || brand || gender ? "Parfum dengan filter ini gak ketemu." : "Belum ada parfum."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/parfum"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}