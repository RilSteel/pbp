import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { isSafeImageSrc } from "@/lib/format";
import { cldUrl } from "@/lib/cloudinary";
import DeleteButton from "@/components/admin/DeleteButton";
import AdminSearchBar, { AdminFilterSelect } from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";
import Button from "@/components/ui/Button";

const PAGE_SIZE = 10;

type Props = { searchParams: Promise<{ q?: string; tag?: string; page?: string }> };

export default async function AdminArtikelListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q, tag } = sp;

  const where: Prisma.ArtikelWhereInput = {
    ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    ...(tag ? { tag } : {}),
  };

  const total = await prisma.artikel.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const [tags, artikels] = await Promise.all([
    prisma.artikel.findMany({ select: { tag: true }, distinct: ["tag"], orderBy: { tag: "asc" } }),
    prisma.artikel.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Artikel
        </h1>
        <Button variant="primary" asChild className="px-5 py-2.5 text-xs">
          <Link href="/admin/artikel/new">+ Tambah Artikel</Link>
        </Button>
      </div>

      <AdminSearchBar placeholder="Cari artikel...">
        <AdminFilterSelect
          name="tag"
          options={tags.map((t) => ({ value: t.tag, label: t.tag }))}
          placeholder="Semua tag"
        />
      </AdminSearchBar>

<ul className="space-y-3 md:hidden">
  {artikels.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">
      {q || tag ? "Artikel dengan filter ini gak ketemu." : "Belum ada artikel."}
    </li>
  )}
  {artikels.map((a) => (
    <li key={a.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-2xl shrink-0">{a.emoji}</span>
        <div className="min-w-0">
          <p className="font-medium text-heading break-words">{a.title}</p>
          <p className="text-xs text-text-muted">{a.tag} · {a.views.toLocaleString()} dibaca</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
        <Link href={`/admin/artikel/${a.id}`} className="inline-flex items-center px-3 min-h-11 rounded-lg text-xs font-medium text-primary hover:bg-primary/5 transition-colors">Edit</Link>
        <DeleteButton endpoint={`/api/admin/artikel/${a.id}`} itemName={a.title} itemType="artikel" />
      </div>
    </li>
  ))}
</ul>
      <div className="hidden md:block bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3">Foto</th>
              <th className="px-5 py-3">Judul</th>
              <th className="px-5 py-3">Tag</th>
              <th className="px-5 py-3">Dibaca</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {artikels.map((a) => (
              <tr key={a.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  {isSafeImageSrc(a.imageUrl) ? (
                    <Image src={cldUrl(a.imageUrl, 96)} alt="" width={40} height={40} className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <span className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-lg">
                      {a.emoji}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3 text-heading font-medium">{a.title}</td>
                <td className="px-5 py-3 text-text-muted">{a.tag}</td>
                <td className="px-5 py-3 text-text-muted">{a.views.toLocaleString()}</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/admin/artikel/${a.id}`}
                      className="inline-flex items-center px-3 min-h-[44px] rounded-lg text-xs font-medium text-primary hover:bg-primary/5 hover:underline transition-colors"
                    >
                      Edit
                    </Link>
                    <DeleteButton
                      endpoint={`/api/admin/artikel/${a.id}`}
                      itemName={a.title}
                      itemType="artikel"
                    />
                  </div>
                </td>
              </tr>
            ))}
            {artikels.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                  {q || tag ? "Artikel dengan filter ini gak ketemu." : "Belum ada artikel."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/artikel"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
