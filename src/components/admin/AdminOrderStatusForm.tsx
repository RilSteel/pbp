"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

const STATUSES = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "COMPLETED", "CANCELLED"] as const;

const LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  PAID: "Dibayar",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

type Props = {
  orderId: string;
  currentStatus: string;
  currentTracking: string;
};

export default function AdminOrderStatusForm({ orderId, currentStatus, currentTracking }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [tracking, setTracking] = useState(currentTracking);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, trackingNumber: tracking.trim() || undefined }),
    });
    const data = await res.json().catch(() => null);
    setSaving(false);
    if (!res.ok) {
      setError(data?.error ?? "Gagal menyimpan perubahan.");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="order-status" className="block text-xs text-text-muted mb-1">Status</label>
        <select
          id="order-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-heading"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{LABEL[s]}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="order-tracking" className="block text-xs text-text-muted mb-1">
          Nomor resi (wajib saat Dikirim untuk pesanan online)
        </label>
        <input
          id="order-tracking"
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          maxLength={64}
          className="w-full min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-heading"
        />
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {saved && <p role="status" className="text-sm text-success">Status tersimpan.</p>}
      <Button type="button" variant="primary" onClick={save} isLoading={saving} disabled={saving} className="min-h-11 w-full sm:w-auto">
        Simpan perubahan
      </Button>
    </div>
  );
}