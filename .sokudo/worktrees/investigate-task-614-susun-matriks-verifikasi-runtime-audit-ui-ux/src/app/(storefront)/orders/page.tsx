"use client";

import { Suspense, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
  CircleDollarSign,
  CircleX,
  Clock3,
  ListFilter,
  Package,
  PackageOpen,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatIndonesianDate } from "@/lib/format";
import type { OrderListItem, OrderListMeta } from "@/lib/api-types";
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/lib/order-status";
import type { OrderStatus } from "@prisma/client";
import Button from "@/components/ui/Button";

const STATUS_BADGE: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  PAID: "bg-blue-100 text-blue-800",
  PROCESSING: "bg-indigo-100 text-indigo-800",
  SHIPPED: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-danger/10 text-danger",
};

type StatusFilter = "" | OrderStatus;
const STATUS_FILTERS: StatusFilter[] = ["", ...ORDER_STATUSES];
const STATUS_FILTER_ICONS: Record<StatusFilter, LucideIcon> = {
  "": ListFilter,
  PENDING_PAYMENT: Clock3,
  PAID: CircleDollarSign,
  PROCESSING: Package,
  SHIPPED: Truck,
  COMPLETED: CircleCheckBig,
  CANCELLED: CircleX,
};

export function getInitialStatusFilter(value: string | null): StatusFilter {
  return value && ORDER_STATUSES.includes(value as OrderStatus) ? value as OrderStatus : "";
}

const PAGE_SIZE = 10;

function OrdersContent() {
  const searchParams = useSearchParams();
  const { status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [meta, setMeta] = useState<OrderListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => getInitialStatusFilter(searchParams.get("status")));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status !== "authenticated") return;

    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (statusFilter) params.set("status", statusFilter);

    fetch(`/api/orders?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setOrders(data.data ?? []);
        setMeta(data.meta ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [status, router, page, statusFilter]);

  function handleFilterChange(next: StatusFilter) {
    setLoading(true);
    setStatusFilter(next);
    setPage(1);
  }

  function goToPage(next: number) {
    setLoading(true);
    setPage(next);
  }

  if (status === "loading" || loading) {
    return (
      <>
        <main className="pt-20 min-h-screen">
          <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
            <div className="h-8 w-48 bg-surface animate-pulse rounded mb-8" />
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 bg-surface animate-pulse rounded-2xl" />
              ))}
            </div>
          </div>
        </main>
      </>
    );
  }

  const totalPages = meta?.totalPages ?? 0;

  return (
    <>
      <main className="pt-20 min-h-screen">
        <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
          <h1 className="font-cormorant text-4xl font-light text-heading mb-6">
            Pesanan Saya
          </h1>

          <div className="flex flex-wrap items-stretch gap-2 mb-8">
            {STATUS_FILTERS.map((s) => {
              const FilterIcon = STATUS_FILTER_ICONS[s];

              return (
                <Button
                  key={s || "all"}
                  type="button"
                  size="sm"
                  variant={statusFilter === s ? "primary" : "secondary"}
                  onClick={() => handleFilterChange(s)}
                  className="max-w-full gap-1.5 px-3 py-2 text-left text-xs whitespace-normal"
                >
                  <FilterIcon size={14} aria-hidden="true" className="shrink-0" />
                  {s === "" ? "Semua" : ORDER_STATUS_LABELS[s]}
                </Button>
              );
            })}
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-16">
              <PackageOpen
                size={48}
                aria-hidden="true"
                className="mx-auto text-border mb-4"
              />
              <p className="text-sm text-text-muted mb-6">
                {statusFilter
                  ? `Tidak ada pesanan dengan status ${ORDER_STATUS_LABELS[statusFilter]}.`
                  : "Belum ada pesanan."}
              </p>
              <Button variant="primary" asChild>
                <Link href="/parfum">Mulai Belanja</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-background border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <Link
                      href={`/orders/${order.id}`}
                      className="flex-1 min-w-0 no-underline hover:opacity-80 transition-opacity group"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
                        <span className="text-xs text-text-muted font-mono">
                          #{order.id.slice(0, 8)}
                        </span>
                        <span
                          className={`text-[0.65rem] tracking-wider font-medium px-2 py-0.5 rounded-full ${
                            STATUS_BADGE[order.status] ?? "bg-surface text-text-muted"
                          }`}
                        >
                          {ORDER_STATUS_LABELS[order.status as OrderStatus] ?? order.status}
                        </span>
                      </div>
                      <p className="text-sm text-heading">
                        {order.itemCount} item — Rp {order.total.toLocaleString("id-ID")}
                      </p>
                      <p className="text-xs text-text-muted mt-0.5">
                        {formatIndonesianDate(order.createdAt)}
                      </p>
                    </Link>
                    <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:shrink-0">
                      {order.status === "PENDING_PAYMENT" && (
                        <Button variant="primary" size="sm" asChild>
                          <Link href={`/orders/${order.id}`}>Bayar</Link>
                        </Button>
                      )}
                      <Link
                        href={`/orders/${order.id}`}
                        aria-label="Lihat detail pesanan"
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-muted hover:text-primary transition-colors"
                      >
                        <ChevronRight size={18} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center gap-3 mt-8 sm:justify-between">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => goToPage(Math.max(1, page - 1))}
                    className="flex-1 sm:flex-none"
                  >
                    <ChevronLeft size={14} /> Sebelumnya
                  </Button>
                  <p className="order-first w-full text-center text-xs text-text-muted sm:order-none sm:w-auto">
                    Halaman {meta?.page} dari {totalPages} ({meta?.total} pesanan)
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => goToPage(page + 1)}
                    className="flex-1 sm:flex-none"
                  >
                    Berikutnya <ChevronRight size={14} />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={
      <main className="pt-20 min-h-screen">
        <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
          <p role="status" className="text-sm text-text-muted">Memuat pesanan...</p>
        </div>
      </main>
    }>
      <OrdersContent />
    </Suspense>
  );
}
