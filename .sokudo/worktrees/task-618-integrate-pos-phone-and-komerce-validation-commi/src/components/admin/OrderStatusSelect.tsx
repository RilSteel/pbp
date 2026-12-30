"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ORDER_STATUS_LABELS,
  canTransition,
} from "@/lib/order-status";
import type { OrderStatus } from "@prisma/client";

export default function OrderStatusSelect({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const current = currentStatus as OrderStatus;
  const options = ORDER_STATUS_LABELS[current]
    ? Object.entries(ORDER_STATUS_LABELS).filter(([value]) =>
        canTransition(current, value as OrderStatus)
      )
    : [];

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value;
    let trackingNumber: string | undefined;
    if (next === "SHIPPED") {
      const input = window.prompt("Masukkan nomor resi pengiriman:");
      if (input === null) return;
      if (input.trim() === "") {
        alert("Nomor resi wajib diisi saat pesanan dikirim.");
        return;
      }
      trackingNumber = input.trim();
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, trackingNumber }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error ?? "Gagal mengubah status pesanan.");
      }
      router.refresh();
    } catch {
      alert("Gagal mengubah status pesanan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <select
      value={currentStatus}
      onChange={handleChange}
      disabled={saving || options.length === 0}
      className={`border rounded-lg px-2 py-2.5 text-xs font-medium cursor-pointer focus:outline-none focus:border-primary disabled:opacity-50 ${
        currentStatus === "PENDING_PAYMENT"
          ? "border-amber-300 bg-amber-50 text-amber-800"
          : currentStatus === "PAID"
            ? "border-blue-300 bg-blue-50 text-blue-800"
            : currentStatus === "PROCESSING"
              ? "border-indigo-300 bg-indigo-50 text-indigo-800"
              : currentStatus === "SHIPPED"
                ? "border-purple-300 bg-purple-50 text-purple-800"
                : currentStatus === "COMPLETED"
                  ? "border-green-300 bg-green-50 text-green-800"
                  : "border-danger bg-danger/10 text-danger"
      }`}
    >
      {options.length === 0 ? (
        <option value={currentStatus}>{ORDER_STATUS_LABELS[current]}</option>
      ) : (
        options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))
      )}
    </select>
  );
}