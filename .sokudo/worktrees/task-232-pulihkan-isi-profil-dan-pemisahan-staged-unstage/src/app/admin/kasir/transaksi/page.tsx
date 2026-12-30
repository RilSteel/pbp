import Link from "next/link";
import Button from "@/components/ui/Button";
import TransactionHistoryTable from "@/components/admin/kasir/TransactionHistoryTable";

export const revalidate = 0;

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? "" : "";
}

export default async function TransactionHistoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const dateFrom = first(params.dateFrom);
  const dateTo = first(params.dateTo);
  const paymentMethod = first(params.paymentMethod);
  const page = first(params.page);
  const pageSize = first(params.pageSize);
  const query = new URLSearchParams();
  if (dateFrom) query.set("dateFrom", dateFrom);
  if (dateTo) query.set("dateTo", dateTo);
  if (paymentMethod) query.set("paymentMethod", paymentMethod);
  if (page) query.set("page", page);
  if (pageSize) query.set("pageSize", pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-cormorant text-3xl text-heading">Riwayat Transaksi</h1>
          <p className="mt-1 text-sm text-text-muted">Transaksi kasir dan tautan cetak ulang struk.</p>
        </div>
        <Button variant="secondary" size="sm" className="min-h-11" asChild>
          <Link href="/admin/kasir">Kembali ke kasir</Link>
        </Button>
      </div>

      <form action="/admin/kasir/transaksi" method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-background p-4">
        <label className="flex flex-col gap-1 text-sm text-heading">
          Dari tanggal
          <input type="date" name="dateFrom" min="0001-01-01" max="9999-12-31" defaultValue={dateFrom} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:border-primary" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-heading">
          Sampai tanggal
          <input type="date" name="dateTo" min="0001-01-01" max="9999-12-31" defaultValue={dateTo} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:border-primary" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-heading">
          Metode bayar
          <select name="paymentMethod" defaultValue={paymentMethod} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:border-primary">
            <option value="">Semua metode</option>
            <option value="cash">Tunai</option>
            <option value="midtrans">Midtrans</option>
            <option value="qris">QRIS</option>
            <option value="bank_transfer">Transfer bank</option>
          </select>
        </label>
        <Button type="submit" size="sm" className="min-h-11">Terapkan filter</Button>
        <Button variant="secondary" size="sm" className="min-h-11" asChild>
          <Link href="/admin/kasir/transaksi">Reset</Link>
        </Button>
      </form>

      <TransactionHistoryTable key={query.toString()} query={query.toString()} />
    </div>
  );
}
