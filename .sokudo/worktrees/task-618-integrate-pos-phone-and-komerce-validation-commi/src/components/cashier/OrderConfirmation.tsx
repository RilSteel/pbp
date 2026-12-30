import Link from "next/link";
import { Receipt, Clock } from "lucide-react";
import Button from "@/components/ui/Button";
import type { OrderDetailResponse } from "@/lib/api-types";

type Props = {
  order: OrderDetailResponse;
  change: number;
};

export default function OrderConfirmation({ order, change }: Props) {
  const dibayar = order.total + change;
  const isPendingPayment = order.status === "PENDING_PAYMENT" && order.paymentMethod && order.paymentMethod !== "cash";

  return (
    <div className="bg-background border border-border rounded-2xl p-6 max-w-2xl">
      <div className="flex items-center gap-2 font-cormorant text-xl text-heading mb-5">
        <Receipt size={20} />
        <span>Order {order.id}</span>
        <span className="text-sm font-normal text-text-muted">
          — {order.status === "PAID" ? "Lunas" : isPendingPayment ? "Menunggu Pembayaran" : order.status}
        </span>
      </div>

      {isPendingPayment && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-sm text-amber-800">
          <Clock size={16} />
          <span>
            Pembayaran via {order.paymentMethod} menunggu konfirmasi.
            Order akan diproses setelah pembayaran diverifikasi.
          </span>
        </div>
      )}

      <ul className="divide-y divide-border text-sm">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between py-1.5">
            <span className="text-text-muted">
              {i.parfumName} × {i.quantity}
            </span>
            <span className="text-heading">
              Rp {(i.priceAtOrder * i.quantity).toLocaleString("id-ID")}
            </span>
          </li>
        ))}
      </ul>

      <div className="border-t border-border pt-3 mt-3 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-text-muted">Subtotal</span>
          <span>Rp {order.subtotal.toLocaleString("ID")}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-muted">Ongkos Kirim</span>
          <span>Rp {(order.shippingCost ?? 0).toLocaleString("ID")}</span>
        </div>
        <div className="flex justify-between font-medium">
          <span className="text-heading">Total</span>
          <span className="text-heading">Rp {order.total.toLocaleString("ID")}</span>
        </div>
        {order.paymentMethod && order.paymentMethod !== "cash" && (
          <div className="flex justify-between">
            <span className="text-text-muted">Metode</span>
            <span>{order.paymentMethod}</span>
          </div>
        )}
        {order.paymentMethod === "cash" && (
          <>
            <div className="flex justify-between">
              <span className="text-text-muted">Dibayar (Tunai)</span>
              <span>Rp {dibayar.toLocaleString("ID")}</span>
            </div>
            <div className="flex justify-between font-cormorant text-lg text-primary">
              <span>Kembalian</span>
              <span>Rp {change.toLocaleString("ID")}</span>
            </div>
          </>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button variant="primary" asChild>
          <Link href="/admin/kasir">Order Baru</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href={`/admin/kasir/receipt/${order.id}`}>Cetak Struk</Link>
        </Button>
      </div>
    </div>
  );
}
