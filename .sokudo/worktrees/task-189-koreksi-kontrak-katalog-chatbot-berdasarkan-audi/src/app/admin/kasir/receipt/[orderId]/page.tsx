import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { Printer } from "lucide-react";

export const revalidate = 0;

async function getOrder(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) return null;
  return {
    id: order.id,
    status: order.status,
    channel: order.channel,
    paymentMethod: order.paymentMethod,
    paymentTransactionId: order.paymentTransactionId,
    paymentStatus: order.paymentStatus,
    items: order.items.map((i) => ({
      id: i.id,
      parfumName: i.parfumName,
      priceAtOrder: i.priceAtOrder,
      quantity: i.quantity,
    })),
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    total: order.total,
    createdAt: order.createdAt.toISOString(),
  };
}

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const order = await getOrder(orderId);

  if (!order) notFound();

  return (
    <div className="py-6 max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6 no-print">
        <h1 className="font-cormorant text-2xl text-heading">Struk Pembayaran</h1>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 text-sm text-text-muted hover:text-primary transition-colors"
          >
            <Printer size={16} />
            Cetak
          </button>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/kasir">Kembali</Link>
          </Button>
        </div>
      </div>

      <div className="bg-background border border-border rounded-2xl p-6 receipt-container">
        <div className="receipt-header mb-6">
          <h2 className="font-cormorant text-xl text-heading">Fhreiz Fragrance</h2>
          <p className="text-xs text-text-muted">Struk Pembayaran — Non-Taxable</p>
          <p className="text-xs text-text-muted">Order #{order.id}</p>
        </div>

        <div className="space-y-1 text-sm mb-4">
          <div className="flex justify-between">
            <span className="text-text-muted">Tanggal</span>
            <span>{new Date(order.createdAt).toLocaleString("id-ID")}</span>
          </div>
          {order.paymentMethod && (
            <div className="flex justify-between">
              <span className="text-text-muted">Metode</span>
              <span>{order.paymentMethod}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-text-muted">Status</span>
            <span>{order.status === "PAID" ? "Lunas" : order.status}</span>
          </div>
          {order.paymentTransactionId && (
            <div className="flex justify-between">
              <span className="text-text-muted">Transaction ID</span>
              <span className="font-mono text-xs">{order.paymentTransactionId}</span>
            </div>
          )}
        </div>

        <div className="border-t border-border pt-3 mb-3 space-y-1">
          {order.items.map((i) => (
            <div key={i.id} className="flex justify-between text-sm">
              <span>
                {i.parfumName} × {i.quantity}
              </span>
              <span>
                Rp {(i.priceAtOrder * i.quantity).toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-border pt-3 space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">Subtotal</span>
            <span>
              Rp {order.subtotal.toLocaleString("id-ID")}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">Total</span>
            <span className="font-semibold">
              Rp {order.total.toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-border text-center text-sm text-text-muted">
          <p>Terima kasih telah berbelanja!</p>
          <p className="text-xs mt-1">Struk ini sah sebagai bukti pembayaran.</p>
        </div>
      </div>
    </div>
  );
}
