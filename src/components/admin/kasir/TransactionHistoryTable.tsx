"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

type Transaction = {
  id: string;
  createdAt: string;
  paymentMethod: string | null;
  status: string;
  total: number;
  items: { id: string; parfumName: string; quantity: number; priceAtOrder: number }[];
  kasir: { id: string; name: string | null } | null;
};

type Result = {
  items: Transaction[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

type View =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; result: Result };

const paymentLabels: Record<string, string> = {
  cash: "Tunai",
  midtrans: "Midtrans",
  qris: "QRIS",
  bank_transfer: "Transfer bank",
};

export function formatPaymentMethod(method: string | null): string {
  return paymentLabels[method ?? ""] ?? method ?? "—";
}

const statusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu pembayaran",
  PAID: "Lunas",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pageHref(query: string, page: number) {
  const params = new URLSearchParams(query);
  if (page > 1) params.set("page", String(page));
  else params.delete("page");
  const search = params.toString();
  return search ? `/admin/kasir/transaksi?${search}` : "/admin/kasir/transaksi";
}

function ReceiptLink({ id }: { id: string }) {
  return (
    <Button variant="secondary" size="sm" className="min-h-11" asChild>
      <Link href={`/admin/kasir/receipt/${encodeURIComponent(id)}`}>Cetak Struk</Link>
    </Button>
  );
}

export default function TransactionHistoryTable({ query }: { query: string }) {
  const [view, setView] = useState<View>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/admin/kasir/transaksi?${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(typeof payload.error === "string" ? payload.error : "Gagal memuat transaksi.");
        }
        if (!controller.signal.aborted) setView({ status: "success", result: payload as Result });
      } catch (error) {
        if (!controller.signal.aborted) {
          setView({ status: "error", message: error instanceof Error ? error.message : "Gagal memuat transaksi." });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [query, retry]);

  if (view.status === "loading") {
    return <p role="status" className="rounded-2xl border border-border bg-background p-6 text-sm text-text-muted">Memuat transaksi…</p>;
  }

  if (view.status === "error") {
    return (
      <div role="alert" className="space-y-3 rounded-2xl border border-border bg-background p-6">
        <p className="text-sm text-heading">{view.message}</p>
        <Button type="button" variant="secondary" size="sm" className="min-h-11" onClick={() => {
          setView({ status: "loading" });
          setRetry((value) => value + 1);
        }}>Coba lagi</Button>
      </div>
    );
  }

  const { items, page, total, totalPages } = view.result;
  const firstItem = total === 0 || items.length === 0 ? 0 : (page - 1) * view.result.pageSize + 1;
  const lastItem = firstItem === 0 ? 0 : firstItem + items.length - 1;

  return (
    <section aria-label="Daftar transaksi kasir" className="space-y-4">
      <p className="text-sm text-text-muted" role="status">
        {total === 0 ? "Belum ada transaksi yang cocok." : `Menampilkan ${firstItem}–${lastItem} dari ${total} transaksi`}
      </p>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-background p-6 text-sm text-text-muted">
          <p>{total === 0 ? "Ubah filter atau kembali lagi setelah ada transaksi kasir." : "Halaman ini kosong."}</p>
          {total > 0 && (
            <Button variant="secondary" size="sm" className="mt-3 min-h-11" asChild>
              <Link href={pageHref(query, 1)}>Ke halaman pertama</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {items.map((order) => (
              <article key={order.id} className="space-y-3 rounded-2xl border border-border bg-background p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-text-muted">{formatDate(order.createdAt)}</p>
                    <p className="mt-1 text-sm font-medium text-heading">Rp {order.total.toLocaleString("id-ID")}</p>
                  </div>
                  <span className="text-xs text-heading">{statusLabels[order.status] ?? order.status}</span>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-text-muted">Metode</dt><dd>{formatPaymentMethod(order.paymentMethod)}</dd>
                  <dt className="text-text-muted">Item</dt><dd>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</dd>
                  <dt className="text-text-muted">Kasir</dt><dd>{order.kasir?.name ?? "Tidak tersedia"}</dd>
                </dl>
                <ReceiptLink id={order.id} />
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-background md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-border text-xs text-text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Tanggal</th>
                  <th scope="col" className="px-4 py-3 font-medium">Metode</th>
                  <th scope="col" className="px-4 py-3 font-medium">Item</th>
                  <th scope="col" className="px-4 py-3 font-medium">Total</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Kasir</th>
                  <th scope="col" className="px-4 py-3 font-medium">Struk</th>
                </tr>
              </thead>
              <tbody>
                {items.map((order) => (
                  <tr key={order.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 text-heading">{formatDate(order.createdAt)}</td>
                    <td className="px-4 py-3">{formatPaymentMethod(order.paymentMethod)}</td>
                    <td className="px-4 py-3">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                    <td className="px-4 py-3 font-medium text-heading">Rp {order.total.toLocaleString("id-ID")}</td>
                    <td className="px-4 py-3">{statusLabels[order.status] ?? order.status}</td>
                    <td className="px-4 py-3">{order.kasir?.name ?? "Tidak tersedia"}</td>
                    <td className="px-4 py-3"><ReceiptLink id={order.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {totalPages > 1 && (
        <nav aria-label="Halaman transaksi" className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-sm text-text-muted">Halaman {page} dari {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Button variant="secondary" size="sm" className="min-h-11" asChild>
                <Link href={pageHref(query, page - 1)}>Sebelumnya</Link>
              </Button>
            )}
            {page < totalPages && (
              <Button variant="secondary" size="sm" className="min-h-11" asChild>
                <Link href={pageHref(query, page + 1)}>Berikutnya</Link>
              </Button>
            )}
          </div>
        </nav>
      )}
    </section>
  );
}
