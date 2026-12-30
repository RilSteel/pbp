import type { SalesReport } from "@/lib/sales-report-service";

const paymentLabels: Record<string, string> = {
  cash: "Tunai",
  midtrans: "Midtrans",
  qris: "QRIS",
  bank_transfer: "Transfer bank",
  unknown: "Tidak tercatat",
};

function formatMoney(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00+07:00`).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SalesChart({ report }: { report: SalesReport }) {
  const width = 720;
  const height = 240;
  const horizontalPadding = 16;
  const bottomPadding = 24;
  const chartHeight = height - bottomPadding;
  const gap = 8;
  const maximumRevenue = Math.max(...report.days.map((day) => day.revenue), 0);
  const barWidth = Math.max(
    4,
    (width - horizontalPadding * 2 - gap * Math.max(report.days.length - 1, 0)) /
      Math.max(report.days.length, 1),
  );

  return (
    <section aria-labelledby="sales-chart-heading" className="sales-report-chart rounded-2xl border border-border bg-background p-5">
      <h2 id="sales-chart-heading" className="font-cormorant text-2xl text-heading">Grafik omzet harian</h2>
      <svg
        role="img"
        aria-label={`Grafik omzet harian ${report.from} sampai ${report.to} WIB.`}
        viewBox={`0 0 ${width} ${height}`}
        className="mt-4 h-auto w-full text-heading"
      >
        <line x1={horizontalPadding} x2={width - horizontalPadding} y1={chartHeight} y2={chartHeight} stroke="currentColor" strokeWidth="1" />
        {report.days.map((day, index) => {
          const barHeight = maximumRevenue === 0 ? 0 : (day.revenue / maximumRevenue) * (chartHeight - 12);
          const x = horizontalPadding + index * (barWidth + gap);
          const y = chartHeight - barHeight;
          return (
            <rect key={day.date} x={x} y={y} width={barWidth} height={barHeight} fill="currentColor" rx="2">
              <title>{`${formatDate(day.date)}: ${formatMoney(day.revenue)}`}</title>
            </rect>
          );
        })}
      </svg>
    </section>
  );
}

export default function ReportTable({ report }: { report: SalesReport }) {
  return (
    <div className="sales-report-print-area space-y-6">
      <section aria-label="Ringkasan penjualan" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-background p-5">
          <p className="text-xs uppercase tracking-wider text-text-muted">Pesanan berhasil</p>
          <p className="mt-2 text-2xl font-semibold text-heading">{report.summary.orderCount.toLocaleString("id-ID")}</p>
        </div>
        <div className="rounded-2xl border border-border bg-background p-5">
          <p className="text-xs uppercase tracking-wider text-text-muted">Item terjual</p>
          <p className="mt-2 text-2xl font-semibold text-heading">{report.summary.itemCount.toLocaleString("id-ID")}</p>
        </div>
        <div className="rounded-2xl border border-border bg-background p-5">
          <p className="text-xs uppercase tracking-wider text-text-muted">Pendapatan</p>
          <p className="mt-2 text-2xl font-semibold text-heading">{formatMoney(report.summary.revenue)}</p>
        </div>
      </section>

      {report.missingPaidAtCount > 0 && (
        <p role="note" className="rounded-xl border border-border bg-background p-4 text-sm text-text-muted">
          {report.missingPaidAtCount.toLocaleString("id-ID")} pesanan dibayar tanpa tanggal pembayaran tidak ikut dihitung
        </p>
      )}

      <SalesChart report={report} />

      <section aria-labelledby="sales-by-day-heading" className="rounded-2xl border border-border bg-background">
        <div className="border-b border-border px-5 py-4">
          <h2 id="sales-by-day-heading" className="font-cormorant text-2xl text-heading">Rekap per hari pembayaran</h2>
        </div>
<ul className="space-y-3 md:hidden">
  {report.days.map((day) => (
    <li key={day.date} className="rounded-2xl border border-border bg-background p-4 space-y-2">
      <p className="font-medium text-heading">{formatDate(day.date)}</p>
      <p className="text-xs text-text-muted">{day.orderCount.toLocaleString("id-ID")} pesanan · {day.itemCount.toLocaleString("id-ID")} item</p>
      <p className="border-t border-border pt-2 text-sm font-medium text-heading">{formatMoney(day.revenue)}</p>
    </li>
  ))}
</ul>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-border text-xs text-text-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Tanggal pembayaran</th>
                <th scope="col" className="px-5 py-3 font-medium">Pesanan</th>
                <th scope="col" className="px-5 py-3 font-medium">Item</th>
                <th scope="col" className="px-5 py-3 font-medium">Pendapatan</th>
              </tr>
            </thead>
            <tbody>
              {report.days.map((day) => (
                <tr key={day.date} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 text-heading">{formatDate(day.date)}</td>
                  <td className="px-5 py-3">{day.orderCount.toLocaleString("id-ID")}</td>
                  <td className="px-5 py-3">{day.itemCount.toLocaleString("id-ID")}</td>
                  <td className="px-5 py-3 font-medium text-heading">{formatMoney(day.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {report.rows.length === 0 ? (
        <div role="status" className="rounded-2xl border border-border bg-background p-8 text-sm text-text-muted">
          Belum ada penjualan berhasil pada filter ini.
        </div>
      ) : (
        <>
          <section aria-labelledby="sales-detail-heading" className="rounded-2xl border border-border bg-background">
            <div className="border-b border-border px-5 py-4">
              <h2 id="sales-detail-heading" className="font-cormorant text-2xl text-heading">Detail penjualan</h2>
            </div>
<ul className="space-y-3 md:hidden">
  {report.rows.map((row) => (
    <li key={row.orderId} className="rounded-2xl border border-border bg-background p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-xs text-heading">#{row.orderId}</p>
        <p className="text-xs text-text-muted">{formatDate(row.date)}</p>
      </div>
      <p className="text-xs text-text-muted">{row.channel === "ONLINE" ? "Online" : "POS"} · {paymentLabels[row.paymentMethod ?? "unknown"] ?? row.paymentMethod} · {row.itemCount.toLocaleString("id-ID")} item</p>
      <p className="border-t border-border pt-2 text-sm font-medium text-heading">{formatMoney(row.total)}</p>
    </li>
  ))}
</ul>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-border text-xs text-text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Tanggal</th>
                    <th scope="col" className="px-5 py-3 font-medium">Pesanan</th>
                    <th scope="col" className="px-5 py-3 font-medium">Kanal</th>
                    <th scope="col" className="px-5 py-3 font-medium">Metode</th>
                    <th scope="col" className="px-5 py-3 font-medium">Item</th>
                    <th scope="col" className="px-5 py-3 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => (
                    <tr key={row.orderId} className="border-b border-border last:border-0">
                      <td className="px-5 py-3 text-heading">{formatDate(row.date)}</td>
                      <td className="px-5 py-3 font-mono text-xs">#{row.orderId}</td>
                      <td className="px-5 py-3">{row.channel === "ONLINE" ? "Online" : "POS"}</td>
                      <td className="px-5 py-3">{paymentLabels[row.paymentMethod ?? "unknown"] ?? row.paymentMethod}</td>
                      <td className="px-5 py-3">{row.itemCount.toLocaleString("id-ID")}</td>
                      <td className="px-5 py-3 font-medium text-heading">{formatMoney(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
