import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/roles";
import { formatIndonesianDate } from "@/lib/format";
import AdminOrderStatusForm from "@/components/admin/AdminOrderStatusForm";

export const revalidate = 0;

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  PAID: "Dibayar",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) redirect("/login");

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: { select: { name: true } }, items: true },
  });
  if (!order) notFound();

  const address = [order.fullAddress, order.districtName, order.cityName, order.provinceName, order.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="inline-flex min-h-11 items-center text-sm text-text-muted hover:text-primary">
        ← Kembali ke pesanan
      </Link>

      <header>
        <p className="font-mono text-xs text-text-muted">#{order.id}</p>
        <h1 className="font-cormorant text-2xl md:text-3xl font-light text-heading">Detail pesanan</h1>
        <p className="mt-1 text-sm text-text-muted">
          {formatIndonesianDate(order.createdAt.toISOString())} · {order.channel === "ONLINE" ? "Online" : "POS"} · {STATUS_LABEL[order.status] ?? order.status}
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-background p-4 md:p-6 space-y-4">
        <h2 className="font-cormorant text-xl font-light text-heading border-b border-border pb-3">Ubah status</h2>
        <AdminOrderStatusForm
          orderId={order.id}
          currentStatus={order.status}
          currentTracking={order.trackingNumber ?? ""}
        />
      </section>

      <section className="rounded-2xl border border-border bg-background p-4 md:p-6 space-y-3">
        <h2 className="font-cormorant text-xl font-light text-heading border-b border-border pb-3">Pembeli</h2>
        <p className="text-sm text-heading">{order.recipientName ?? order.user?.name ?? "Pengguna"}</p>
        <p className="text-sm text-text-muted break-all">{order.userEmailSnapshot ?? "Email tidak tersedia"}</p>
        <p className="text-sm text-text-muted">{order.recipientPhone ?? "Telepon tidak tersedia"}</p>
        <p className="text-sm text-text-muted break-words">{address || "Alamat tidak tersedia"}</p>
      </section>

      <section className="rounded-2xl border border-border bg-background p-4 md:p-6 space-y-3">
        <h2 className="font-cormorant text-xl font-light text-heading border-b border-border pb-3">Pengiriman</h2>
        <p className="text-sm text-text-muted">
          {order.courier && order.service ? `${order.courier.toUpperCase()} · ${order.service}` : "Tanpa layanan kurir"}
        </p>
        <p className="text-sm text-text-muted">
          Resi: {order.trackingNumber ? <span className="font-mono text-heading">{order.trackingNumber}</span> : "Belum ada"}
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-background p-4 md:p-6 space-y-3">
        <h2 className="font-cormorant text-xl font-light text-heading border-b border-border pb-3">Item</h2>
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="text-heading break-words">{item.parfumName}</p>
                {item.variantLabel && <p className="text-xs text-text-muted">{item.variantLabel}</p>}
                <p className="text-xs text-text-muted">{item.quantity} × {rupiah(item.priceAtOrder)}</p>
              </div>
              <p className="shrink-0 text-heading">{rupiah(item.quantity * item.priceAtOrder)}</p>
            </li>
          ))}
        </ul>
        <div className="border-t border-border pt-3 space-y-1 text-sm">
          <p className="flex justify-between text-text-muted"><span>Subtotal</span><span>{rupiah(order.subtotal)}</span></p>
          <p className="flex justify-between text-text-muted">
            <span>Ongkir</span>
            <span>{order.shippingCost != null ? rupiah(order.shippingCost) : "—"}</span>
          </p>
          <p className="flex justify-between font-medium text-heading"><span>Total</span><span>{rupiah(order.total)}</span></p>
        </div>
      </section>
    </div>
  );
}
