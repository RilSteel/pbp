import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import DeleteButton from "@/components/admin/DeleteButton";
import AdminSearchBar, { AdminFilterSelect } from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";
import Button from "@/components/ui/Button";

const CATEGORIES = [
  "Floral", "Woody", "Citrus", "Fruity", "Spicy",
  "Gourmand", "Aquatic", "Resinous", "Aromatic",
];

const PAGE_SIZE = 10;

type Props = { searchParams: Promise<{ q?: string; category?: string; page?: string }> };

export default async function AdminNotesListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q, category } = sp;

  const where: Prisma.NoteWhereInput = {
    ...(q ? { label: { contains: q, mode: "insensitive" } } : {}),
    ...(category ? { category } : {}),
  };

  const total = await prisma.note.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const notes = await prisma.note.findMany({
    where,
    orderBy: { category: "asc" },
    include: { _count: { select: { parfumNotes: true } } },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Notes
        </h1>
        <Button variant="primary" asChild className="px-5 py-2.5 text-xs">
          <Link href="/admin/notes/new">+ Tambah Note</Link>
        </Button>
      </div>

      <AdminSearchBar placeholder="Cari note...">
        <AdminFilterSelect
          name="category"
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
          placeholder="Semua kategori"
        />
      </AdminSearchBar>

<ul className="space-y-3 md:hidden">
  {notes.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">
      {q || category ? "Note dengan filter ini gak ketemu." : "Belum ada note."}
    </li>
  )}
  {notes.map((n) => (
    <li key={n.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-2xl shrink-0">{n.emoji}</span>
        <div className="min-w-0">
          <p className="font-medium text-heading break-words">{n.label}</p>
          <p className="text-xs text-text-muted">{n.category} · {n._count.parfumNotes} parfum</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
        <Link href={`/admin/notes/${n.id}`} className="inline-flex items-center px-3 min-h-11 rounded-lg text-xs font-medium text-primary hover:bg-primary/5 transition-colors">Edit</Link>
        <DeleteButton endpoint={`/api/admin/notes/${n.id}`} itemName={n.label} itemType="note" />
      </div>
    </li>
  ))}
</ul>
      <div className="hidden md:block bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3"></th>
              <th className="px-5 py-3">Nama</th>
              <th className="px-5 py-3">Kategori</th>
              <th className="px-5 py-3">Dipakai di</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {notes.map((n) => (
              <tr key={n.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 text-lg">{n.emoji}</td>
                <td className="px-5 py-3 text-heading font-medium">{n.label}</td>
                <td className="px-5 py-3 text-text-muted">{n.category}</td>
                <td className="px-5 py-3 text-text-muted">{n._count.parfumNotes} parfum</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/admin/notes/${n.id}`}
                      className="inline-flex items-center px-3 min-h-[44px] rounded-lg text-xs font-medium text-primary hover:bg-primary/5 hover:underline transition-colors"
                    >
                      Edit
                    </Link>
                    <DeleteButton
                      endpoint={`/api/admin/notes/${n.id}`}
                      itemName={n.label}
                      itemType="note"
                    />
                  </div>
                </td>
              </tr>
            ))}
            {notes.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                  {q || category ? "Note dengan filter ini gak ketemu." : "Belum ada note."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/notes"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
