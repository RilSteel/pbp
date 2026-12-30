import Link from "next/link";
import { auth } from "@/auth";
import { isOwnerRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export const REPORT_HUB_CARDS = [
  {
    href: "/admin/laporan/penjualan",
    title: "Rekap Penjualan",
    code: "S1-1-A / S1-1-E",
    description: "Lihat rekap transaksi berhasil dan cetak atau simpan sebagai PDF, serta unduh CSV.",
  },
  {
    href: "/admin/laporan/koleksi",
    title: "Statistik Koleksi",
    code: "S1-1-F",
    description: "Lihat jumlah parfum dan total stok per brand serta produk terlaris.",
  },
  {
    href: "/admin/laporan/katalog",
    title: "Laporan Katalog",
    code: "S1-2-C",
    description: "Lihat daftar katalog parfum, lalu cetak atau simpan sebagai PDF.",
  },
] as const;

export default async function ReportsHubPage() {
  const session = await auth();
  if (!session?.user || !isOwnerRole(session.user.role)) {
    return <p role="alert" className="rounded-2xl border border-border bg-background p-6 text-sm text-text-muted">Halaman laporan hanya dapat diakses pemilik.</p>;
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-wider text-text-muted">Pusat laporan</p>
        <h1 className="mt-1 font-cormorant text-3xl text-heading">Laporan</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">Pilih laporan yang ingin ditinjau. Semua akses di halaman ini khusus untuk pemilik toko.</p>
      </header>

      <section aria-label="Daftar laporan" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {REPORT_HUB_CARDS.map((card) => (
          <Link key={card.href} href={card.href} className="group rounded-2xl border border-border bg-background p-5 no-underline transition-colors hover:border-primary">
            <p className="text-xs uppercase tracking-wider text-text-muted">{card.code}</p>
            <h2 className="mt-3 font-cormorant text-2xl text-heading group-hover:text-primary">{card.title}</h2>
            <p className="mt-2 text-sm leading-6 text-text-muted">{card.description}</p>
            <span className="mt-5 block text-sm font-medium text-heading group-hover:text-primary">Buka laporan →</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
