import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import AdminSearchBar, { AdminFilterSelect } from "@/components/admin/AdminSearchBar";
import AdminPagination from "@/components/admin/AdminPagination";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "PENDING_PAYMENT", label: "Menunggu Pembayaran" },
  { value: "PAID", label: "Dibayar" },
  { value: "PROCESSING", label: "Diproses" },
  { value: "SHIPPED", label: "Dikirim" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

type Props = { searchParams: Promise<{ q?: string; status?: string; page?: string }> };

export default async function AdminOrdersListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { q, status } = sp;

  const where: Prisma.OrderWhereInput = {
    channel: "ONLINE",
    ...(status ? { status: status as Prisma.OrderWhereInput["status"] } : {}),
    ...(q
      ? {
          OR: [
            { recipientName: { contains: q, mode: "insensitive" } },
            { recipientPhone: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.order.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(sp.page) || 1), totalPages);

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true } },
      items: { select: { quantity: true } },
    },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-cormorant text-3xl text-heading">
          Kelola Pesanan
        </h1>
      </div>

      <AdminSearchBar placeholder="Cari pesanan...">
        <AdminFilterSelect
          name="status"
          options={STATUS_OPTIONS}
          placeholder="Semua status"
        />
      </AdminSearchBar>

<ul className="space-y-3 md:hidden">
  {orders.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">
      {q || status ? "Gak ada pesanan yang cocok dengan filter itu." : "Belum ada pesanan."}
    </li>
  )}
  {orders.map((o) => (
    <li key={o.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-heading font-medium"><Link href={`/admin/orders/${o.id}`} className="underline">#{o.id}</Link></p>
          <p className="font-medium text-heading">{o.user?.name ?? "Pengguna"}</p>
          <p className="text-xs text-text-muted">{o.recipientPhone ?? "Walk-in"}</p>
        </div>
        <p className="shrink-0 text-right text-sm text-heading">Rp {o.total.toLocaleString("id-ID")}</p>
      </div>
      <p className="text-xs text-text-muted">
        {o.items.reduce((sum, i) => sum + i.quantity, 0)} item · {o.createdAt.toLocaleDateString("id-ID", { year: "numeric", month: "short", day: "numeric" })}
      </p>
      <div>
        <OrderStatusSelect orderId={o.id} currentStatus={o.status} />
        {o.trackingNumber && (
          <span className="block text-xs text-text-muted mt-1">
            Resi: <span className="font-mono">{o.trackingNumber}</span>
          </span>
        )}
      </div>
    </li>
  ))}
</ul>
      <div className="hidden md:block bg-background border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Item</th>
              <th className="px-5 py-3">Total</th>
              <th className="px-5 py-3">Tanggal</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 font-mono text-xs text-heading font-medium">
                  <Link href={`/admin/orders/${o.id}`} className="underline">#{o.id}</Link>
                </td>
                <td className="px-5 py-3 text-heading font-medium">
                  {o.user?.name ?? "Pengguna"}
                  <span className="block text-xs text-text-muted font-normal">{o.recipientPhone ?? "Walk-in"}</span>
                </td>
                <td className="px-5 py-3 text-text-muted">
                  {o.items.reduce((sum, i) => sum + i.quantity, 0)} item
                </td>
                <td className="px-5 py-3 text-text-muted">
                  Rp {o.total.toLocaleString("id-ID")}
                </td>
                <td className="px-5 py-3 text-text-muted text-xs">
                  {o.createdAt.toLocaleDateString("id-ID", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </td>
                <td className="px-5 py-3">
                  <OrderStatusSelect orderId={o.id} currentStatus={o.status} />
                  {o.trackingNumber && (
                    <span className="block text-xs text-text-muted mt-1">
                      Resi: <span className="font-mono">{o.trackingNumber}</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-text-muted">
                  {q || status
                    ? "Gak ada pesanan yang cocok dengan filter itu."
                    : "Belum ada pesanan."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        basePath="/admin/orders"
        currentPage={currentPage}
        totalPages={totalPages}
        searchParams={sp}
      />
    </div>
  );
}
