import Link from "next/link";
import { auth } from "@/auth";
import Button from "@/components/ui/Button";
import { isOwnerRole } from "@/lib/roles";
import { getDefaultReportRange, parseReportRange, type ReportRange } from "@/lib/report-range";
import {
  getSalesReport,
  isSalesReportLimitError,
  type SalesReport,
} from "@/lib/sales-report-service";
import { buildReportQuery, getPresetQuery } from "./report-page-utils";
import PrintButton from "./PrintButton";
import ReportTable from "./ReportTable";
import "./print.css";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? "" : "";
}

function filtersFromRange(range: ReportRange) {
  return { channel: range.channel, paymentMethod: range.paymentMethod };
}

function FilterForm({ range, raw, error }: { range?: ReportRange; raw: SearchParams; error?: string }) {
  const from = range?.from ?? first(raw.from);
  const to = range?.to ?? first(raw.to);
  const channel = range?.channel ?? (first(raw.channel) === "semua" ? "" : first(raw.channel));
  const paymentMethod = range?.paymentMethod ?? (first(raw.paymentMethod) === "semua" ? "" : first(raw.paymentMethod));
  return (
    <div className="sales-report-no-print space-y-3">
      <form method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-background p-4">
        <label className="flex flex-col gap-1 text-sm text-heading">
          Dari tanggal
          <input required type="date" name="from" defaultValue={from} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-heading">
          Sampai tanggal
          <input required type="date" name="to" defaultValue={to} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-heading">
          Kanal
          <select name="channel" defaultValue={channel} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none">
            <option value="">Semua kanal</option>
            <option value="ONLINE">Online</option>
            <option value="POS">POS</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-heading">
          Metode bayar
          <select name="paymentMethod" defaultValue={paymentMethod} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none">
            <option value="">Semua metode</option>
            <option value="cash">Tunai</option>
            <option value="midtrans">Midtrans</option>
            <option value="qris">QRIS</option>
            <option value="bank_transfer">Transfer bank</option>
          </select>
        </label>
        <Button type="submit" size="sm">Terapkan filter</Button>
        <Button variant="secondary" size="sm" asChild>
          <Link href="/admin/laporan/penjualan">Reset</Link>
        </Button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

function Presets({ range, today }: { range: ReportRange; today: string }) {
  const filters = filtersFromRange(range);
  return (
    <nav aria-label="Preset rentang laporan" className="sales-report-no-print flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" asChild><Link href={`/admin/laporan/penjualan?${getPresetQuery(1, today, filters)}`}>Hari ini</Link></Button>
      <Button variant="secondary" size="sm" asChild><Link href={`/admin/laporan/penjualan?${getPresetQuery(7, today, filters)}`}>7 hari</Link></Button>
      <Button variant="secondary" size="sm" asChild><Link href={`/admin/laporan/penjualan?${getPresetQuery(30, today, filters)}`}>30 hari</Link></Button>
    </nav>
  );
}

export default async function SalesReportPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session?.user || !isOwnerRole(session.user.role)) {
    return <p role="alert" className="rounded-2xl border border-border bg-background p-6 text-sm text-text-muted">Halaman laporan hanya dapat diakses pemilik.</p>;
  }

  const raw = await searchParams;
  const parsed = parseReportRange(raw);
  if (!parsed.ok) {
    return (
      <div className="sales-report-print-root space-y-6">
        <header>
          <h1 className="font-cormorant text-3xl text-heading">Rekap Penjualan</h1>
          <p className="mt-1 text-sm text-text-muted">S1-1-A · Rekap transaksi berhasil berdasarkan rentang WIB.</p>
        </header>
        <FilterForm raw={raw} error={parsed.error} />
      </div>
    );
  }

  let report: SalesReport;
  try {
    report = await getSalesReport(parsed.value);
  } catch (error) {
    if (!isSalesReportLimitError(error)) throw error;
    return (
      <div className="sales-report-print-root space-y-6">
        <header>
          <h1 className="font-cormorant text-3xl text-heading">Rekap Penjualan</h1>
          <p className="mt-1 text-sm text-text-muted">S1-1-A · Rekap transaksi berhasil berdasarkan tanggal pembayaran WIB.</p>
        </header>
        <FilterForm raw={raw} error={error.message} />
      </div>
    );
  }
  const query = buildReportQuery({ from: parsed.value.from, to: parsed.value.to, ...filtersFromRange(parsed.value) });
  const csvHref = `/api/admin/laporan/penjualan/csv?${query}`;
  const today = getDefaultReportRange().to;
  return (
    <div className="sales-report-print-root space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-text-muted">Laporan penjualan · S1-1-A</p>
          <h1 className="mt-1 font-cormorant text-3xl text-heading">Rekap Penjualan</h1>
          <p className="mt-1 text-sm text-text-muted">{parsed.value.from} sampai {parsed.value.to} WIB. Tanggal laporan mengikuti tanggal pembayaran; status yang dihitung: dibayar hingga selesai.</p>
        </div>
        <div className="sales-report-no-print flex flex-wrap gap-2">
          <PrintButton />
          <Button size="sm" asChild><a href={csvHref} download>Unduh CSV</a></Button>
        </div>
      </header>
      <FilterForm range={parsed.value} raw={raw} />
      <Presets range={parsed.value} today={today} />
      <ReportTable report={report} />
    </div>
  );
}
