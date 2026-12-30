import Link from "next/link";
import { getOwnInvoiceHistory } from "@/lib/invoice-service";
import Button from "@/components/ui/Button";

type InvoiceHistoryProps = {
  userId: string;
  reloadHref?: string;
};

export default async function InvoiceHistory({ userId, reloadHref = "/profile" }: InvoiceHistoryProps) {
  let orders;
  try {
    orders = await getOwnInvoiceHistory(userId);
  } catch {
    return (
      <section aria-labelledby="invoice-history-heading" className="mt-8">
        <h2 id="invoice-history-heading" className="font-cormorant text-2xl font-light text-heading mb-4">Riwayat Invoice</h2>
        <p role="alert" className="text-sm text-danger mb-4">Gagal memuat riwayat invoice.</p>
        <Button variant="secondary" asChild><Link href={reloadHref}>Muat Ulang Profil</Link></Button>
      </section>
    );
  }

  return (
    <section aria-labelledby="invoice-history-heading" className="mt-8">
      <h2 id="invoice-history-heading" className="font-cormorant text-2xl font-light text-heading mb-4">Riwayat Invoice</h2>
      {orders.length === 0 ? (
        <p className="text-sm text-text-muted">Belum ada invoice. Invoice tersedia setelah pesanan dibayar.</p>
      ) : (
        <ul className="divide-y divide-border border border-border rounded-2xl px-4 bg-background">
          {orders.map((order) => (
            <li key={order.id} className="py-4 text-sm text-heading">
              <Link href={`/orders/${encodeURIComponent(order.id)}/invoice`} className="inline-flex items-center min-h-11 max-w-full break-all text-primary underline focus-visible:outline-2 focus-visible:outline-offset-4">
                Invoice #{order.id}
              </Link>
              <p className="text-text-muted mt-1"><time dateTime={order.createdAt.toISOString()}>{order.createdAt.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</time></p>
              <p className="mt-1">Rp {order.total.toLocaleString("id-ID")}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
