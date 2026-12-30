"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import PaymentMethodSelector from "@/components/cashier/PaymentMethodSelector";
import OrderConfirmation from "@/components/cashier/OrderConfirmation";
import type { CartResponse, OrderDetailResponse } from "@/lib/api-types";
import { fetchCart } from "@/lib/cart-api";
import {
  startPosMidtransPayment,
  markPosOrderPaid,
  decidePosPoll,
  POS_POLL_INTERVAL_MS,
  PosSnapTokenError,
} from "@/lib/pos-payment-client";

type PaymentMethod = "cash" | "midtrans" | "qris" | "bank_transfer";

const inputCls =
  "w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors";

const TRANSFER_BANK_ACCOUNT = {
  bank: "BCA",
  number: "1234567890",
  name: "Fragrance de la Vie",
} as const;

export default function CheckoutForm() {
  const router = useRouter();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [recipientName, setRecipientName] = useState("POS Customer");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [confirmed, setConfirmed] = useState<OrderDetailResponse | null>(null);
  const [paymentPending, setPaymentPending] = useState(false);
  const [markingPaid, setMarkingPaid] = useState(false);
  const [pollExpired, setPollExpired] = useState(false);
  const [snapRedirectUrl, setSnapRedirectUrl] = useState<string | null>(null);
  const [midtransEnabled, setMidtransEnabled] = useState<boolean | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const pendingPosOrderIdRef = useRef<string | null>(null);
  const pollingOrderIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    fetchCart()
      .then(setCart)
      .catch(() => setError("Gagal memuat keranjang."))
      .finally(() => setLoading(false));
  }, []);

  const subtotal = cart?.subtotal ?? 0;
  const paidNum = amountPaid ? Number(amountPaid) : 0;
  const change = method === "cash" ? Math.max(0, paidNum - subtotal) : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cart || cart.items.length === 0) {
      setError("Keranjang kosong.");
      return;
    }
    if (method !== "cash" && !recipientPhone.trim()) {
      setError("No. HP wajib diisi untuk pembayaran non-tunai.");
      return;
    }
    if (method === "cash" && paidNum < subtotal) {
      setError(`Uang kurang Rp ${(subtotal - paidNum).toLocaleString("id-ID")}.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (method === "midtrans") {
        await handleMidtransPayment();
      } else {
        await handleDirectPayment();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat pesanan."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMidtransPayment() {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    const result = await startPosMidtransPayment(
      fetch,
      {
        recipientName: recipientName.trim() || "POS Customer",
        recipientPhone: recipientPhone.trim() || undefined,
      },
      idempotencyKeyRef.current,
      pendingPosOrderIdRef.current,
    ).catch((err) => {
      if (err instanceof PosSnapTokenError) {
        pendingPosOrderIdRef.current = err.orderId;
      }
      throw err;
    });
    pendingPosOrderIdRef.current = null;

    setSnapRedirectUrl(result.redirectUrl);
    setPaymentPending(true);
    setPollExpired(false);
    pollingOrderIdRef.current = result.orderId;
    startStatusPolling(result.orderId);
  }

  function startStatusPolling(orderId: string) {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      try {
        const checkRes = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
        if (checkRes.ok) {
          const orderData = await checkRes.json();
          const action = decidePosPoll(orderData.status ?? null, attempts);
          if (action === "paid") {
            clearInterval(timer);
            pollingRef.current = null;
            setConfirmed(orderData);
            setPaymentPending(false);
          } else if (action === "cancelled") {
            clearInterval(timer);
            pollingRef.current = null;
            setError("Pembayaran gagal/dibatalkan. Silakan coba lagi.");
            setPaymentPending(false);
          } else if (action === "timeout") {
            clearInterval(timer);
            pollingRef.current = null;
            setPollExpired(true);
          }
        }
      } catch {
      }
    }, POS_POLL_INTERVAL_MS);

    pollingRef.current = timer;
  }

  async function handleDirectPayment() {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKeyRef.current ?? "",
      },
      body: JSON.stringify({
        channel: "POS",
        paymentMethod: method,
        recipientName: recipientName.trim() || "POS Customer",
        recipientPhone: recipientPhone.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error ?? "Gagal membuat pesanan.");
    setConfirmed(data);
  }

  async function handleMarkPaid(orderId: string) {
    setMarkingPaid(true);
    setError(null);
    try {
      await markPosOrderPaid(fetch, orderId);
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      setPaymentPending(false);
      setSnapRedirectUrl(null);
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? "Gagal memuat order.");
      setConfirmed(data as OrderDetailResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menandai lunas.");
    } finally {
      setMarkingPaid(false);
    }
  }

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/payment/config", { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) {
          setMidtransEnabled(false);
          return;
        }
        const data = await res.json().catch(() => null);
        setMidtransEnabled(data?.midtransEnabled === true);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setMidtransEnabled(false);
      });
    return () => ctrl.abort();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-6 bg-surface animate-pulse rounded" />
        ))}
      </div>
    );
  }

  if (confirmed) {
    const showMarkPaid =
      confirmed.status === "PENDING_PAYMENT" &&
      (confirmed.paymentMethod === "bank_transfer" || confirmed.paymentMethod === "qris");
    return (
      <div className="space-y-4 max-w-2xl">
        <OrderConfirmation order={confirmed} change={change} />
        {showMarkPaid && (
          <div className="bg-background border border-border rounded-2xl p-4">
            <p className="text-sm text-text-muted mb-3">
              Tekan setelah dana transfer terlihat di mutasi bank.
            </p>
            <Button
              type="button"
              variant="primary"
              isLoading={markingPaid}
              disabled={markingPaid}
              onClick={() => handleMarkPaid(confirmed.id)}
            >
              Tandai Lunas
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (paymentPending && snapRedirectUrl) {
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="bg-background border border-border rounded-2xl p-6">
          <div className="flex items-center gap-2 font-cormorant text-xl text-heading mb-4">
            <span className="animate-pulse">⏳</span> Menunggu Pembayaran
          </div>
          <p className="text-sm text-text-muted mb-4">
            Anda akan diarahkan ke halaman pembayaran Midtrans.
            Mohon selesaikan pembayaran dalam 2 jam.
          </p>
          <a
            href={snapRedirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button variant="primary" className="w-full">
              Buka Halaman Pembayaran Midtrans
            </Button>
          </a>
          <p className="mt-4 text-xs text-text-muted text-center">
            Otomatis memeriksa status setiap 5 detik…
          </p>
          {pollExpired && (
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800 space-y-3">
              <p>
                Pembayaran belum terkonfirmasi otomatis setelah 2 menit
                pemantauan. Order-nya tetap berlaku 2 jam — silakan cek
                status pembayaran di Midtrans, lalu pantau lagi.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!pollingOrderIdRef.current) return;
                  setPollExpired(false);
                  startStatusPolling(pollingOrderIdRef.current);
                }}
              >
                Pantau Lagi 2 Menit
              </Button>
            </div>
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => router.push("/admin/kasir")}
        >
          Kembali ke Kasir
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      <div>
        <label className="block text-[0.7rem] tracking-widest uppercase text-text-muted mb-1.5">
          Nama Penerima (opsional)
        </label>
        <input
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          className={inputCls}
          placeholder="POS Customer"
        />
      </div>

      <div>
        <label className="block text-[0.7rem] tracking-widest uppercase text-text-muted mb-1.5">
          No. HP {method !== "cash" && <span className="text-danger">*</span>}
        </label>
        <input
          type="tel"
          value={recipientPhone}
          onChange={(e) => setRecipientPhone(e.target.value)}
          className={inputCls}
          placeholder="08xxxxxxxxxx"
          required={method !== "cash"}
        />
      </div>

      <div>
        <label className="block text-[0.7rem] tracking-widest uppercase text-text-muted mb-1.5">
          Metode Pembayaran
        </label>
        <PaymentMethodSelector value={method} onChange={(m) => { setMethod(m as PaymentMethod); setError(null); }} midtransEnabled={midtransEnabled ?? false} />
      </div>

      {method === "cash" && (
        <div>
          <label className="block text-[0.7rem] tracking-widest uppercase text-text-muted mb-1.5">
            Jumlah Dibayar
          </label>
          <input
            type="number"
            min={subtotal > 0 ? subtotal : 1}
            step={500}
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            className={inputCls}
            placeholder={`Rp ${subtotal.toLocaleString("id-ID")}`}
          />
          {paidNum >= subtotal && paidNum > 0 && (
            <p className="mt-2 text-sm text-text-muted">
              Kembalian:{" "}
              <b className="text-heading">
                Rp {change.toLocaleString("id-ID")}
              </b>
            </p>
          )}
        </div>
      )}

      {method === "bank_transfer" && (
        <div className="bg-background border border-border rounded-xl p-4 space-y-2">
          <p className="text-sm text-text-muted">
            Transfer ke rekening berikut. Konfirmasi pembayaran setelah transfer.
          </p>
          <p className="font-mono text-sm text-heading">
            Bank: {TRANSFER_BANK_ACCOUNT.bank} · Rek: {TRANSFER_BANK_ACCOUNT.number} · a/n: {TRANSFER_BANK_ACCOUNT.name}
          </p>
        </div>
      )}


      <div className="border-t border-border pt-4 flex justify-between items-center">
        <span className="text-sm text-text-muted">Total</span>
        <span className="font-cormorant text-xl font-semibold text-heading">
          Rp {subtotal.toLocaleString("id-ID")}
        </span>
      </div>

      <Button
        type="submit"
        variant="primary"
        isLoading={submitting}
        disabled={
          submitting ||
          (method === "cash" && (paidNum < subtotal || paidNum <= 0)) ||
          (method !== "cash" && !recipientPhone.trim())
        }
      >
        {submitting
          ? "Memproses…"
          : method === "midtrans"
          ? "Bayar via Midtrans"
          : method === "bank_transfer"
          ? "Bayar via Transfer"
          : "Bayar & Buat Order"}
      </Button>
    </form>
  );
}
