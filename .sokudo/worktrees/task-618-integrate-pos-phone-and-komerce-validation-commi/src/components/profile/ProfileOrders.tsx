import Link from "next/link";
import Button from "@/components/ui/Button";
import { ORDER_STATUS_LABELS } from "@/lib/order-status";
import { getProfileOrderSummary, type ProfileOrderCounts } from "@/lib/profile-order-service";

const SHORTCUTS = [
  { status: "PENDING_PAYMENT", label: "Belum Bayar" },
  { status: "PAID", label: "Dibayar" },
  { status: "PROCESSING", label: "Diproses" },
  { status: "SHIPPED", label: "Dikirim" },
  { status: "COMPLETED", label: "Selesai" },
] as const satisfies ReadonlyArray<{ status: keyof ProfileOrderCounts; label: string }>;

function formatProfileOrderDate(date: Date): string {
  return `${date.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
  })} WIB`;
}

type ProfileOrdersProps = {
  userId: string;
  reloadHref?: string;
};

export default async function ProfileOrders({ userId, reloadHref = "/profile" }: ProfileOrdersProps) {
  let summary;
  try {
    summary = await getProfileOrderSummary(userId);
  } catch {
    return (
      <section aria-labelledby="profile-orders-heading" className="mt-8">
        <h2 id="profile-orders-heading" className="font-cormorant text-2xl font-light text-heading mb-4">
          Pesanan &amp; Status
        </h2>
        <p role="alert" className="text-sm text-danger mb-4">Gagal memuat ringkasan pesanan.</p>
        <Button variant="secondary" asChild><Link href={reloadHref}>Muat Ulang Profil</Link></Button>
      </section>
    );
  }

  return (
    <section aria-labelledby="profile-orders-heading" className="mt-8">
      <h2 id="profile-orders-heading" className="font-cormorant text-2xl font-light text-heading mb-4">
        Pesanan &amp; Status
      </h2>
      <nav aria-label="Pintasan status pesanan" className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {SHORTCUTS.map(({ status, label }) => (
          <Link
            key={status}
            href={`/orders?status=${status}`}
            className="min-h-20 border border-border rounded-xl px-3 py-3 bg-background text-heading hover:border-primary transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span className="block text-xs text-text-muted">{label}</span>
            <span className="block mt-2 text-xl font-medium">{summary.counts[status]}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        <div className="flex flex-col items-start gap-3 mb-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-cormorant text-2xl font-light text-heading">Pesanan Terbaru</h3>
          <Button
            variant="secondary"
            size="sm"
            asChild
            className="w-full whitespace-normal text-center sm:w-auto"
          >
            <Link href="/orders">Lihat semua pesanan</Link>
          </Button>
        </div>

        {summary.latest.length === 0 ? (
          <p className="text-sm text-text-muted">Belum ada pesanan online.</p>
        ) : (
          <ul className="divide-y divide-border border border-border rounded-2xl px-4 bg-background">
            {summary.latest.map((order) => (
              <li key={order.id} className="py-4 text-sm text-heading">
                <Link
                  href={`/orders/${encodeURIComponent(order.id)}`}
                  className="block min-h-11 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  <span className="font-mono text-xs text-text-muted">#{order.id.slice(0, 8)}</span>
                  <span className="ml-3 text-xs text-text-muted">{ORDER_STATUS_LABELS[order.status]}</span>
                  <span className="block mt-1">Rp {order.total.toLocaleString("id-ID")}</span>
                  <time className="block mt-1 text-xs text-text-muted" dateTime={order.createdAt.toISOString()}>
                    {formatProfileOrderDate(order.createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
