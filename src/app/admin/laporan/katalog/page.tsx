import Link from "next/link";
import { auth } from "@/auth";
import Button from "@/components/ui/Button";
import { isOwnerRole } from "@/lib/roles";
import PrintCatalogButton from "./PrintCatalogButton";
import { CATALOG_REPORT_PAGE_SIZE, getCatalogReport } from "./catalog-report-service";
import styles from "./catalog-report.module.css";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ page?: string }>;
};

function AccessState({ status }: { status: 401 | 403 }) {
  const anonymous = status === 401;

  return (
    <section
      data-access-status={status}
      role="alert"
      className="rounded-2xl border border-border bg-background p-6 sm:p-8"
    >
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-text-muted">Akses {status}</p>
      <h1 className="mt-3 font-cormorant text-3xl text-heading">
        {anonymous ? "Masuk diperlukan" : "Laporan khusus Pemilik Toko"}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">
        {anonymous
          ? "Silakan masuk dengan akun Pemilik Toko untuk melihat laporan katalog."
          : "Akun ini tidak memiliki izin untuk membuka laporan katalog."}
      </p>
    </section>
  );
}

function formatGender(gender: "UNISEX" | "PRIA" | "WANITA"): string {
  if (gender === "PRIA") return "Pria";
  if (gender === "WANITA") return "Wanita";
  return "Unisex";
}

function formatPrice(price: number | null): string {
  if (price === null) return "Belum diisi";
  return `Rp${price.toLocaleString("id-ID")}`;
}

function CatalogPagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Halaman laporan katalog" className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
      <span className="text-sm text-text-muted">Halaman {page} dari {totalPages}</span>
      <div className="flex flex-wrap gap-2">
        {page > 1 && (
          <Button asChild variant="secondary" size="sm" className="min-h-11">
            <Link href={`/admin/laporan/katalog?page=${page - 1}`}>← Sebelumnya</Link>
          </Button>
        )}
        {page < totalPages && (
          <Button asChild variant="secondary" size="sm" className="min-h-11">
            <Link href={`/admin/laporan/katalog?page=${page + 1}`}>Berikutnya →</Link>
          </Button>
        )}
      </div>
    </nav>
  );
}

export default async function CatalogReportPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) return <AccessState status={401} />;
  if (!isOwnerRole(session.user.role)) return <AccessState status={403} />;

  const params = await searchParams;
  const parsedPage = Number(params.page);
  const requestedPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
  const report = await getCatalogReport(session, requestedPage);
  const generatedAt = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <div className={`${styles.page} space-y-6`}>
      <header className={`${styles.controls} flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between`}>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-text-muted">Laporan Pemilik</p>
          <h1 className="mt-2 font-cormorant text-3xl text-heading sm:text-4xl">Laporan katalog</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-muted">
            Daftar diurutkan berdasarkan nama parfum. Batas {CATALOG_REPORT_PAGE_SIZE} produk per halaman.
          </p>
        </div>
        <PrintCatalogButton />
      </header>

      <p className={`${styles.controls} rounded-2xl border border-border bg-background p-4 text-sm leading-relaxed text-text-muted`}>
        PDF hanya memuat halaman aktif ({report.page} dari {report.totalPages}), bukan seluruh {report.total.toLocaleString("id-ID")} produk.
        Pilih “Simpan sebagai PDF” pada dialog cetak browser.
      </p>

      <section className={`${styles.paper} rounded-2xl border border-border bg-background p-4 sm:p-6`} aria-labelledby="catalog-table-title">
        <div className="mb-5 flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="catalog-table-title" className="font-cormorant text-2xl text-heading">Katalog parfum</h2>
            <p className="mt-1 text-sm text-text-muted">
              Halaman {report.page} dari {report.totalPages} · {report.total.toLocaleString("id-ID")} produk
            </p>
          </div>
          <p className="text-xs text-text-muted">Dibuat {generatedAt} WIB</p>
        </div>

        <div className="overflow-x-auto">
          <table className={`${styles.table} text-sm`}>
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-text-muted">
                <th className="w-[24%] px-3 py-3">Nama parfum</th>
                <th className="w-[18%] px-3 py-3">Brand</th>
                <th className="w-[12%] px-3 py-3">Gender</th>
                <th className="w-[12%] px-3 py-3 text-right">Volume</th>
                <th className="w-[20%] px-3 py-3 text-right">Harga</th>
                <th className="w-[14%] px-3 py-3 text-right">Stok</th>
              </tr>
            </thead>
            <tbody>
              {report.items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3 font-medium text-heading">{item.name}</td>
                  <td className="px-3 py-3 text-text-muted">{item.brandName}</td>
                  <td className="px-3 py-3 text-text-muted">{formatGender(item.gender)}</td>
                  <td className="px-3 py-3 text-right text-text-muted">{item.volume === null ? "Belum diisi" : `${item.volume} ml`}</td>
                  <td className="px-3 py-3 text-right text-text-muted">{formatPrice(item.price)}</td>
                  <td className="px-3 py-3 text-right text-text-muted">{item.stock.toLocaleString("id-ID")}</td>
                </tr>
              ))}
              {report.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-text-muted">Belum ada parfum dalam katalog.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className={styles.controls}>
        <CatalogPagination page={report.page} totalPages={report.totalPages} />
      </div>
    </div>
  );
}
