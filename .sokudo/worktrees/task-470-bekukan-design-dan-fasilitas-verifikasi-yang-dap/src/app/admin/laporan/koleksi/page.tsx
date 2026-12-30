import { auth } from "@/auth";
import { isOwnerRole } from "@/lib/roles";
import { getCollectionReport } from "./collection-report-service";

export const dynamic = "force-dynamic";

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
          ? "Silakan masuk dengan akun Pemilik Toko untuk melihat statistik koleksi katalog."
          : "Akun ini tidak memiliki izin untuk membuka statistik koleksi katalog."}
      </p>
    </section>
  );
}

export default async function CollectionReportPage() {
  const session = await auth();
  if (!session?.user?.id) return <AccessState status={401} />;
  if (!isOwnerRole(session.user.role)) return <AccessState status={403} />;

  const report = await getCollectionReport(session);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-text-muted">Laporan Pemilik</p>
        <h1 className="mt-2 font-cormorant text-3xl text-heading sm:text-4xl">Statistik koleksi katalog</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-muted">
          Ringkasan jumlah parfum dan stok legacy per brand. Brand di sini adalah brand katalog parfum,
          bukan koleksi pribadi pengguna.
        </p>
      </header>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["Brand", report.totals.brandCount],
          ["Parfum", report.totals.parfumCount],
          ["Total stok legacy", report.totals.legacyStock],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-background p-5">
            <dt className="text-xs uppercase tracking-wider text-text-muted">{label}</dt>
            <dd className="mt-2 text-2xl font-semibold text-heading">{Number(value).toLocaleString("id-ID")}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="brand-statistics-title" className="space-y-3">
        <div>
          <h2 id="brand-statistics-title" className="font-cormorant text-2xl text-heading">Stok per brand</h2>
          <p className="mt-1 text-sm text-text-muted">
            Angka stok memakai field stok legacy pada parfum. Stok varian botol tidak dijumlahkan.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-border bg-background">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-text-muted">
                <th className="px-5 py-3">Brand</th>
                <th className="px-5 py-3 text-right">Jumlah parfum</th>
                <th className="px-5 py-3 text-right">Stok legacy</th>
              </tr>
            </thead>
            <tbody>
              {report.brands.map((brand) => (
                <tr key={brand.brandId} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 font-medium text-heading">{brand.brandName}</td>
                  <td className="px-5 py-3 text-right text-text-muted">{brand.parfumCount.toLocaleString("id-ID")}</td>
                  <td className="px-5 py-3 text-right text-text-muted">{brand.legacyStock.toLocaleString("id-ID")}</td>
                </tr>
              ))}
              {report.brands.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-text-muted">Belum ada parfum dalam katalog.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="rounded-2xl border border-border bg-background p-5 text-sm leading-relaxed text-text-muted">
        {report.variantParfumCount > 0
          ? `${report.variantParfumCount.toLocaleString("id-ID")} parfum menggunakan fondasi varian. Laporan ini tetap mengabaikan stok varian dan hanya menjumlahkan stok legacy pada parent parfum.`
          : "Belum ada parfum yang memakai fondasi varian. Laporan tetap hanya membaca stok legacy pada parent parfum."}
      </aside>

      <section aria-labelledby="best-seller-title" className="space-y-3">
        <div>
          <h2 id="best-seller-title" className="font-cormorant text-2xl text-heading">10 produk terlaris</h2>
          <p className="mt-1 text-sm text-text-muted">
            Berdasarkan jumlah item pada pesanan Dibayar, Diproses, Dikirim, dan Selesai; tanpa filter tanggal.
          </p>
        </div>
        {report.bestSellers.length === 0 ? (
          <p className="rounded-2xl border border-border bg-background p-6 text-sm text-text-muted">
            Belum ada penjualan berstatus dibayar hingga selesai.
          </p>
        ) : (
          <ol className="divide-y divide-border rounded-2xl border border-border bg-background">
            {report.bestSellers.map((item, index) => (
              <li key={item.parfumName} className="flex items-center justify-between gap-4 px-5 py-4">
                <span className="min-w-0 text-sm font-medium text-heading">
                  <span className="mr-3 text-text-muted">{index + 1}.</span>{item.parfumName}
                </span>
                <span className="shrink-0 text-sm text-text-muted">{item.quantity.toLocaleString("id-ID")} unit</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
