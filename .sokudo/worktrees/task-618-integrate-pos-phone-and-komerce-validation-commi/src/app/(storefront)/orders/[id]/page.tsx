"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import { formatIndonesianDate } from "@/lib/format";
import type { OrderDetailResponse } from "@/lib/api-types";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const STATUS_BADGE: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  PAID: "bg-blue-100 text-blue-800",
  PROCESSING: "bg-indigo-100 text-indigo-800",
  SHIPPED: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-danger/10 text-danger",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  PAID: "Dibayar",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

type Props = { params: Promise<{ id: string }> };

export default function OrderDetailPage({ params }: Props) {
  const { status } = useSession();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [receiveLoading, setReceiveLoading] = useState(false);
  const [receiveError, setReceiveError] = useState<string | null>(null);
  const [receiveConfirmOpen, setReceiveConfirmOpen] = useState(false);

  async function handleReceive() {
    if (!order || order.status !== "SHIPPED" || receiveLoading) return;
    setReceiveConfirmOpen(false);
    setReceiveLoading(true);
    setReceiveError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/receive`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setReceiveError(data?.error ?? "Gagal mengonfirmasi pesanan. Coba lagi.");
        return;
      }
      const fresh = await fetch(`/api/orders/${order.id}`);
      if (!fresh.ok) {
        setReceiveError("Gagal memperbarui status pesanan. Coba lagi.");
        return;
      }
      setOrder((await fresh.json()) as OrderDetailResponse);
    } catch {
      setReceiveError("Gagal mengonfirmasi pesanan. Coba lagi.");
    } finally {
      setReceiveLoading(false);
    }
  }

  function openReceiveConfirm() {
    if (!order || order.status !== "SHIPPED" || receiveLoading) return;
    setReceiveError(null);
    setReceiveConfirmOpen(true);
  }

  useEffect(() => {
    async function fetchOrder() {
      if (status === "unauthenticated") {
        router.push("/login");
        return;
      }
      if (status !== "authenticated") return;

      const { id } = await params;
      try {
        const res = await fetch(`/api/orders/${id}`);
        if (res.status === 404) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        const data = await res.json();
        setOrder(data as OrderDetailResponse);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [status, router, params]);

  const activeOrderId = order?.id;
  const activeStatus = order?.status;
  const activePayMethod = order?.paymentMethod;
  const [pollAttempts, setPollAttempts] = useState(0);
  const [pollCapped, setPollCapped] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pollSticky, setPollSticky] = useState(false);
  const [pollRound, setPollRound] = useState(0);
  const failStreakRef = useRef(0);
  const payKeyRef = useRef<string | null>(null);

  const snapCleanedRef = useRef(false);
  useEffect(() => {
    if (snapCleanedRef.current || status !== "authenticated") return;
    const search = window.location.search;
    if (
      !search.includes("order_id") &&
      !search.includes("status_code") &&
      !search.includes("transaction_status")
    ) {
      return;
    }
    snapCleanedRef.current = true;
    const sp = new URLSearchParams(search);
    const qOrderId = sp.get("order_id");
    void (async () => {
      try {
        const { id } = await params;
        if (qOrderId && qOrderId === id) {
          const res = await fetch(`/api/orders/${id}`);
          if (res.ok) setOrder((await res.json()) as OrderDetailResponse);
        }
      } catch {
      } finally {
        router.replace(window.location.pathname);
      }
    })();
  }, [status, router, params]);

  useEffect(() => {
    if (!activeOrderId || activeStatus !== "PENDING_PAYMENT" || activePayMethod !== "midtrans") {
      return;
    }
    if (pollCapped) return;
    let tries = 0;
    const delayMs = 4000 + Math.random() * 2000;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/orders/${activeOrderId}`);
        if (!res.ok) throw new Error("poll-failed");
        const data = (await res.json()) as OrderDetailResponse;
        failStreakRef.current = 0;
        setPollError(null);
        setPollSticky(false);
        tries += 1;
        setPollAttempts(tries);
        setOrder(data);
        if (data.status !== "PENDING_PAYMENT") {
          clearOnce(timer);
          return;
        }
        if (tries >= 24) {
          clearOnce(timer);
          setPollCapped(true);
        }
      } catch {
        failStreakRef.current += 1;
        if (failStreakRef.current >= 3) setPollSticky(true);
        setPollError("Gagal memuat status. Mencoba lagi…");
      }
    }, delayMs);

    let cleared = false;
    function clearOnce(t: ReturnType<typeof setInterval>) {
      if (cleared) return;
      cleared = true;
      clearInterval(t);
    }

    async function onVisibility() {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/orders/${activeOrderId}`);
        if (!res.ok) throw new Error("poll-failed");
        const data = (await res.json()) as OrderDetailResponse;
        failStreakRef.current = 0;
        setPollError(null);
        setPollSticky(false);
        setOrder(data);
        if (data.status !== "PENDING_PAYMENT") clearOnce(timer);
      } catch {
        failStreakRef.current += 1;
        if (failStreakRef.current >= 3) setPollSticky(true);
        setPollError("Gagal memuat status. Mencoba lagi…");
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearOnce(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeOrderId, activeStatus, activePayMethod, pollCapped, pollRound]);

  async function handleRefreshStatus() {
    if (!activeOrderId) return;
    setPollCapped(false);
    setPollAttempts(0);
    failStreakRef.current = 0;
    setPollError(null);
    setPollSticky(false);
    try {
      const res = await fetch(`/api/orders/${activeOrderId}`);
      if (res.ok) {
        const data = (await res.json()) as OrderDetailResponse;
        setOrder(data);
        if (data.status !== "PENDING_PAYMENT") return;
      }
    } catch {
      setPollError("Gagal memuat status. Mencoba lagi…");
    }
    setPollRound((r) => r + 1);
  }

  async function handlePayMidtrans() {
    if (!order) return;
    setPayLoading(true);
    setPayError(null);
    try {
      if (!payKeyRef.current || !payKeyRef.current.startsWith(order.id)) {
        payKeyRef.current = `${order.id}-${Date.now()}`;
      }
      const res = await fetch("/api/payment/midtrans/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": payKeyRef.current,
        },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error ?? "Gagal membuat pembayaran.");
      }
      window.location.href = data.redirectUrl;
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Gagal membuat pembayaran.");
    } finally {
      setPayLoading(false);
    }
  }

  if (status === "loading" || loading) {
    return (
      <>
        <main className="pt-20 min-h-screen">
          <div className="px-8 md:px-12 py-16 max-w-4xl mx-auto">
            <div className="h-8 w-48 bg-surface animate-pulse rounded mb-8" />
            <div className="h-48 bg-surface animate-pulse rounded-2xl mb-6" />
            <div className="h-32 bg-surface animate-pulse rounded-2xl" />
          </div>
        </main>
      </>
    );
  }

  if (notFound || !order) {
    return (
      <>
        <main className="pt-20 min-h-screen">
          <div className="px-8 md:px-12 py-16 max-w-4xl mx-auto text-center">
            <Package size={48} className="mx-auto text-border mb-4" />
            <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
              Pesanan Tidak Ditemukan
            </h1>
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 text-sm text-primary no-underline hover:underline"
            >
              <ArrowLeft size={14} /> Kembali ke Daftar Pesanan
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <main className="pt-20 min-h-screen">
        <div className="px-8 md:px-12 py-16 max-w-4xl mx-auto">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 text-xs text-text-muted no-underline hover:text-primary transition-colors mb-8"
          >
            <ArrowLeft size={14} /> Kembali ke Daftar Pesanan
          </Link>

          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-cormorant text-3xl font-light text-heading">
                Detail Pesanan
              </h1>
              <p className="text-xs text-text-muted font-mono mt-1">
                #{order.id}
              </p>
            </div>
            <span
              className={`text-xs tracking-wider font-medium px-3 py-1.5 rounded-full ${
                STATUS_BADGE[order.status] ?? "bg-surface text-text-muted"
              }`}
            >
              {STATUS_LABEL[order.status] ?? order.status}
            </span>
          </div>

          {["PAID", "PROCESSING", "SHIPPED", "COMPLETED"].includes(order.status) && (
            <div className="mb-6">
              <Button variant="secondary" asChild>
                <Link href={`/orders/${encodeURIComponent(order.id)}/invoice`}>Lihat Invoice</Link>
              </Button>
            </div>
          )}

          {order.timeline && order.timeline.length > 0 && (
            <div
              className="bg-background border border-border rounded-2xl p-6 mb-6"
              data-testid="order-timeline"
            >
              <h2 className="font-cormorant text-lg font-light text-heading mb-4">
                Riwayat Status
              </h2>
              <ol className="space-y-4">
                {order.timeline.map((entry, i) => {
                  const isLast = i === order.timeline!.length - 1;
                  return (
                    <li key={`${entry.status}-${entry.at}`} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          isLast ? "bg-primary" : "bg-border"
                        }`}
                      />
                      <div>
                        <p className={`text-sm ${isLast ? "font-medium text-heading" : "text-text-muted"}`}>
                          {STATUS_LABEL[entry.status] ?? entry.status}
                        </p>
                        <p className="text-xs text-text-muted">
                          {new Date(entry.at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {(order.status === "SHIPPED" || order.status === "COMPLETED") && order.trackingNumber && (
            <div className="bg-background border border-border rounded-2xl p-6 mb-6">
              <h2 className="font-cormorant text-lg font-light text-heading mb-3">
                Pengiriman
              </h2>
              <div className="text-sm space-y-1">
                {order.courier && (
                  <p className="text-text-muted">
                    Kurir:{" "}
                    <span className="text-heading font-medium">
                      {[order.courier, order.service].filter(Boolean).join(" ").toUpperCase()}
                    </span>
                  </p>
                )}
                <p className="text-text-muted">
                  Nomor resi:{" "}
                  <span className="text-heading font-mono font-medium">{order.trackingNumber}</span>
                </p>
              </div>
            </div>
          )}

          {order.status === "SHIPPED" && (
            <div className="bg-background border border-primary/30 rounded-2xl p-6 mb-6 text-center">
              <p className="text-sm text-text-muted mb-4 max-w-md mx-auto">
                Sudah menerima pesananmu? Konfirmasi supaya pesanan ditandai selesai.
              </p>
              <Button
                variant="primary"
                size="lg"
                onClick={openReceiveConfirm}
                disabled={receiveLoading}
                className="text-sm"
              >
                {receiveLoading ? "Memproses..." : "Pesanan Diterima"}
              </Button>
              {receiveError && (
                <p role="alert" className="text-sm text-danger mt-3">{receiveError}</p>
              )}
            </div>
          )}

          <ConfirmDialog
            open={receiveConfirmOpen}
            title="Konfirmasi pesanan diterima?"
            message="Pesanan akan ditandai selesai setelah kamu mengonfirmasi penerimaan."
            confirmLabel="Ya, pesanan diterima"
            cancelLabel="Batal"
            onCancel={() => setReceiveConfirmOpen(false)}
            onConfirm={handleReceive}
          />

          <div className="bg-background border border-border rounded-2xl p-6 mb-6">
            <h2 className="font-cormorant text-lg font-light text-heading mb-3">
              Alamat Pengiriman
            </h2>
            <div className="text-sm text-heading space-y-1">
              <p className="font-medium">{order.recipientName}</p>
              <p className="text-text-muted">{order.recipientPhone}</p>
              <p className="text-text-muted">{order.fullAddress}</p>
              <p className="text-text-muted">
                {order.districtName}, {order.cityName}, {order.provinceName} {order.postalCode}
              </p>
            </div>
          </div>

          <div className="bg-background border border-border rounded-2xl p-6 mb-6">
            <h2 className="font-cormorant text-lg font-light text-heading mb-4">
              Item Pesanan
            </h2>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-2">
                  <div>
                    <p className="text-sm font-medium text-heading">{item.parfumName}</p>
                    <p className="text-xs text-text-muted">{item.quantity}x</p>
                  </div>
                  <p className="text-sm font-medium text-heading">
                    Rp {(item.priceAtOrder * item.quantity).toLocaleString("id-ID")}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-background border border-border rounded-2xl p-6 mb-6">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Subtotal</span>
                <span className="font-medium text-heading">
                  Rp {order.subtotal.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Ongkos Kirim</span>
                <span className="text-text-muted">
                  {order.shippingCost !== null
                    ? `Rp ${order.shippingCost.toLocaleString("id-ID")}`
                    : "Belum dihitung"}
                </span>
              </div>
              <div className="border-t border-border pt-3 flex justify-between">
                <span className="text-sm font-medium text-heading">
                  {order.shippingCost !== null ? "Total" : "Total Sementara"}
                </span>
                <span className="font-cormorant text-xl font-semibold text-heading">
                  Rp {order.total.toLocaleString("id-ID")}
                </span>
              </div>
            </div>
          </div>

          {order.status === "PENDING_PAYMENT" && order.paymentMethod === "midtrans" && (
            <div className="bg-background border border-primary/30 rounded-2xl p-6 mb-6 text-center">
              <h2 className="font-cormorant text-lg font-light text-heading mb-2">
                Selesaikan Pembayaran
              </h2>
              <p className="text-sm text-text-muted mb-5 max-w-md mx-auto">
                Pesananmu menunggu pembayaran via Midtrans. Status diperbarui
                otomatis setelah kamu bayar.
              </p>
              <Button
                variant="primary"
                size="lg"
                onClick={handlePayMidtrans}
                disabled={payLoading}
                className="text-sm"
              >
                {payLoading ? "Memproses..." : "Bayar via Midtrans"}
              </Button>
              {payError && (
                <p role="alert" className="text-sm text-danger mt-3">{payError}</p>
              )}
              {pollError && (
                <p
                  role="status"
                  data-testid={pollSticky ? "poll-banner-sticky" : "poll-banner"}
                  className={`text-sm mt-3 ${pollSticky ? "text-amber-700 font-medium" : "text-amber-600"}`}
                >
                  {pollError}
                </p>
              )}
              {!pollCapped && activeStatus === "PENDING_PAYMENT" && (
                <p className="text-xs text-text-muted mt-3">
                  Memeriksa status otomatis… (percobaan {pollAttempts}/24)
                </p>
              )}
              {pollCapped && (
                <div className="mt-4">
                  <p className="text-sm text-text-muted mb-3">
                    Pemeriksaan otomatis selesai (24x). Kalau kamu baru saja
                    bayar, status terakhir mungkin belum masuk.
                  </p>
                  <Button variant="secondary" size="sm" onClick={handleRefreshStatus}>
                    Refresh status
                  </Button>
                </div>
              )}
              {order.expiresAt && (
                <p className="text-xs text-text-muted mt-4">
                  Pesanan otomatis dibatalkan kalau belum dibayar
                  sebelum {new Date(order.expiresAt).toLocaleString("id-ID")}
                </p>
              )}
            </div>
          )}

          {order.status === "PENDING_PAYMENT" && order.paymentMethod !== "midtrans" && (
            <div className="bg-background border border-primary/30 rounded-2xl p-6 mb-6 text-center">
              <h2 className="font-cormorant text-lg font-light text-heading mb-2">
                Konfirmasi Pembayaran
              </h2>
              <p className="text-sm text-text-muted mb-5 max-w-md mx-auto">
                Hubungi admin untuk konfirmasi pembayaran pesanan ini.
              </p>
              {order.expiresAt && (
                <p className="text-xs text-text-muted mt-4">
                  Pesanan otomatis dibatalkan kalau belum dikonfirmasi
                  sebelum {new Date(order.expiresAt).toLocaleString("id-ID")}
                </p>
              )}
            </div>
          )}

          {order.status === "CANCELLED" && order.cancelReason && (
            <div className="bg-background border border-red-200 rounded-2xl p-6 mb-6">
              <p className="text-sm text-danger">
                Alasan pembatalan: {order.cancelReason}
              </p>
            </div>
          )}

          <p className="text-xs text-text-muted text-right">
            Dipesan pada {formatIndonesianDate(order.createdAt)}
          </p>
        </div>
      </main>
    </>
  );
}
