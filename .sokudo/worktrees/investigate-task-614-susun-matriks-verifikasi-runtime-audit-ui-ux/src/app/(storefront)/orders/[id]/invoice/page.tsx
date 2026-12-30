import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { getOwnInvoiceOrder, INVOICE_STATUSES } from "@/lib/invoice-service";
import Button from "@/components/ui/Button";
import PrintInvoiceButton from "@/components/orders/PrintInvoiceButton";
import styles from "./invoice.module.css";

export const revalidate = 0;
export const metadata = { title: "Invoice Pesanan", robots: { index: false } };

const rupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;
const date = (value: Date) => value.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/orders/${id}/invoice`)}`);
  }

  let order;
  try {
    order = await getOwnInvoiceOrder(id, session.user.id);
  } catch {
    return (
      <main className="pt-28 pb-20 px-4 max-w-3xl mx-auto">
        <h1 className="font-cormorant text-3xl text-heading mb-4">Invoice Pesanan</h1>
        <p role="alert" className="text-sm text-danger">Gagal memuat invoice. Muat ulang halaman untuk mencoba lagi.</p>
      </main>
    );
  }
  if (!order) notFound();

  if (!INVOICE_STATUSES.includes(order.status)) {
    return (
      <main className="pt-28 pb-20 px-4 max-w-3xl mx-auto">
        <h1 className="font-cormorant text-3xl text-heading mb-4">Invoice Pesanan</h1>
        <p role="status" className="text-sm text-heading mb-6">
          {order.status === "CANCELLED" ? "Invoice tidak tersedia untuk pesanan yang dibatalkan." : "invoice tersedia setelah pembayaran"}
        </p>
        <Button variant="secondary" asChild><Link href={`/orders/${encodeURIComponent(id)}`}>Kembali ke Pesanan</Link></Button>
      </main>
    );
  }

  const location = [order.districtName, order.provinceName, order.postalCode].filter(Boolean).join(", ");

  return (
    <main className={`${styles.page} pt-28 pb-20 px-4 md:px-8 max-w-3xl mx-auto text-heading`}>
      <div className={`${styles.controls} flex flex-wrap items-center gap-3 mb-6`}>
        <Button variant="secondary" asChild><Link href={`/orders/${encodeURIComponent(id)}`}>Kembali ke Pesanan</Link></Button>
        <PrintInvoiceButton />
      </div>
      <article className={`${styles.paper} bg-background border border-border rounded-2xl p-4 md:p-8`} aria-labelledby="invoice-heading">
        <header className="border-b border-border pb-5 mb-6">
          <p className="font-cormorant text-xl mb-1">Fragrance de la Vie</p>
          <h1 id="invoice-heading" className="font-cormorant text-3xl font-light">Invoice Pesanan</h1>
          <p className="text-sm mt-3 break-all">Nomor pesanan: {order.id}</p>
          <p className="text-sm mt-1">Tanggal: <time dateTime={order.createdAt.toISOString()}>{date(order.createdAt)} WIB</time></p>
        </header>

        <section aria-labelledby="invoice-buyer" className="text-sm space-y-1 mb-6 break-words">
          <h2 id="invoice-buyer" className="font-cormorant text-xl mb-2">Data Pembeli</h2>
          <p>Nama: {order.recipientName || "Tidak tercatat"}</p>
          <p>Email: {order.userEmailSnapshot || "Tidak tercatat"}</p>
          <p>Telepon: {order.recipientPhone || "Tidak tercatat"}</p>
          <p>Alamat: {order.fullAddress || "Tidak tercatat"}</p>
          <p>Kota/Kabupaten: {order.cityName || "Tidak tercatat"}</p>
          {location && <p>{location}</p>}
        </section>

        <table className={`${styles.items} text-sm w-full mb-6`}>
          <caption className="text-left font-cormorant text-xl mb-3">Rincian Item</caption>
          <thead>
            <tr>
              <th scope="col">Produk</th>
              <th scope="col">Jumlah</th>
              <th scope="col">Harga Satuan</th>
              <th scope="col">Jumlah Harga</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>{item.parfumName}</td>
                <td>{item.quantity}</td>
                <td>{rupiah(item.priceAtOrder)}</td>
                <td>{rupiah(item.priceAtOrder * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="grid grid-cols-2 gap-2 border-t border-border pt-4 text-sm">
          <dt>Subtotal</dt><dd className="text-right">{rupiah(order.subtotal)}</dd>
          <dt>Ongkos kirim</dt><dd className="text-right">{order.shippingCost === null ? "Tidak tercatat" : rupiah(order.shippingCost)}</dd>
          <dt className="font-semibold">Total pembayaran</dt><dd className="text-right font-semibold">{rupiah(order.total)}</dd>
        </dl>
        <section aria-labelledby="invoice-payment" className="text-sm space-y-1 border-t border-border pt-4 mt-5 break-words">
          <h2 id="invoice-payment" className="font-cormorant text-xl mb-2">Pembayaran</h2>
          <p>Status pembayaran: Lunas</p>
          <p>Status pesanan: {order.status}</p>
          <p>Metode pembayaran: {order.paymentMethod || "Tidak tercatat"}</p>
          <p>Status transaksi: {order.paymentStatus || "Tidak tercatat"}</p>
          <p>Tanggal pembayaran: {order.paidAt ? <time dateTime={order.paidAt.toISOString()}>{date(order.paidAt)} WIB</time> : "Tidak tercatat"}</p>
        </section>
      </article>
    </main>
  );
}
