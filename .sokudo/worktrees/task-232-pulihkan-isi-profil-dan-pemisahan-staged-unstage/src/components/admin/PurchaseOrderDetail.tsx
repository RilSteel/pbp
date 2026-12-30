"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Prisma } from "@prisma/client";
import Button from "@/components/ui/Button";

type PurchaseOrder = Prisma.PurchaseOrderGetPayload<{
  include: { supplier: true; items: true; receipts: { include: { items: true } } };
}>;
type ReceiptDraft = { purchaseOrderItemId: string; parfumName: string; remaining: number; qty: string; canReceive: boolean };
type ParfumOption = { id: string; name: string; brandId: string };

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ORDERED: "Dipesan",
  PARTIALLY_RECEIVED: "Diterima sebagian",
  RECEIVED: "Diterima",
  CANCELLED: "Batal",
};

export default function PurchaseOrderDetail({ order, parfums }: { order: PurchaseOrder; parfums: ParfumOption[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [receiptItems, setReceiptItems] = useState<ReceiptDraft[]>([]);
  const [linkQueries, setLinkQueries] = useState<Record<string, string>>({});
  const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-heading focus:outline-none focus:ring-2 focus:ring-primary/30";

  async function transition(action: "order" | "cancel") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/purchase-orders/${order.id}/${action}`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Status PO gagal diubah.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status PO gagal diubah.");
    } finally {
      setBusy(false);
    }
  }

  function openReceiptForm() {
    setRequestId(window.crypto.randomUUID());
    setReceiptItems(order.items
      .filter((item) => item.qtyReceived < item.qtyOrdered)
      .map((item) => ({
        purchaseOrderItemId: item.id,
        parfumName: item.parfumName,
        remaining: item.qtyOrdered - item.qtyReceived,
        qty: "",
        canReceive: Boolean(item.parfumId),
      })));
    setReceiptOpen(true);
  }

  async function submitReceipt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const items = receiptItems.filter((item) => Number(item.qty) > 0).map((item) => ({
      purchaseOrderItemId: item.purchaseOrderItemId,
      qty: Number(item.qty),
    }));
    if (items.length === 0) {
      setError("Masukkan jumlah untuk minimal satu item.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch(`/api/admin/purchase-orders/${order.id}/receive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, note: String(form.get("note") ?? "").trim() || undefined, items }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Penerimaan gagal disimpan.");
      setReceiptOpen(false);
      setRequestId("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Penerimaan gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function linkManualItem(itemId: string, parfum: ParfumOption) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/purchase-orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: order.items.map((item) => {
          const selected = item.id === itemId ? parfum : null;
          return {
            brandId: selected?.brandId ?? item.brandId,
            ...(selected || item.parfumId
              ? { parfumId: selected?.id ?? item.parfumId }
              : { parfumName: item.parfumName }),
            qtyOrdered: item.qtyOrdered,
            unitCost: item.unitCost,
          };
        }) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Item PO gagal ditautkan.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Item PO gagal ditautkan.");
    } finally {
      setBusy(false);
    }
  }

  const canCancel = order.status === "DRAFT" || order.status === "ORDERED";
  const canReceive = order.status === "ORDERED" || order.status === "PARTIALLY_RECEIVED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/purchase-orders" className="text-sm text-text-muted underline">← Semua purchase order</Link>
          <h1 className="mt-2 font-cormorant text-3xl text-heading">{order.poNumber}</h1>
          <p className="mt-1 text-sm text-text-muted">{order.supplier.name} · {STATUS_LABELS[order.status] ?? order.status}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.status === "DRAFT" && <Button onClick={() => void transition("order")} disabled={busy || order.items.length === 0 || order.items.some((item) => !item.parfumId)}>Tandai dipesan</Button>}
          {canReceive && <Button variant="secondary" onClick={openReceiptForm} disabled={busy}>Catat penerimaan</Button>}
          {canCancel && <Button variant="danger" onClick={() => void transition("cancel")} disabled={busy}>Batalkan PO</Button>}
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg border border-danger/30 px-4 py-3 text-sm text-danger">{error}</p>}

      {order.status === "DRAFT" && order.items.some((item) => !item.parfumId) && (
        <section className="space-y-3 rounded-xl border border-border bg-background p-4 sm:p-6" aria-labelledby="link-items-title">
          <h2 id="link-items-title" className="text-lg font-medium text-heading">Tautkan nama manual ke katalog</h2>
          <p className="text-sm text-text-muted">Item manual perlu ditautkan ke parfum katalog sebelum PO dapat dipesan dan diterima.</p>
          {order.items.filter((item) => !item.parfumId).map((item) => {
            const query = linkQueries[item.id] ?? "";
            const matches = parfums.filter((parfum) => parfum.brandId === item.brandId && parfum.name.toLocaleLowerCase("id-ID").includes(query.trim().toLocaleLowerCase("id-ID")));
            return (
              <div key={item.id} className="space-y-2 rounded-lg border border-border p-3">
                <p className="text-sm font-medium text-heading">{item.brandName ?? "Brand belum dipilih"} · {item.parfumName}</p>
                {item.brandId ? (
                  <>
                    <label className="block space-y-1 text-sm text-heading">Cari parfum katalog dari brand ini
                      <input type="search" value={query} onChange={(event) => setLinkQueries((current) => ({ ...current, [item.id]: event.target.value }))} className={inputClass} placeholder="Cari parfum…" />
                    </label>
                    <div className="space-y-2">
                      {matches.slice(0, 8).map((parfum) => (
                        <Button key={parfum.id} type="button" size="sm" variant="secondary" onClick={() => void linkManualItem(item.id, parfum)} disabled={busy}>
                          Tautkan ke {parfum.name}
                        </Button>
                      ))}
                      {matches.length === 0 && query.trim() && <p className="text-xs text-text-muted">Tidak ada parfum katalog yang cocok di brand ini.</p>}
                    </div>
                  </>
                ) : <p className="text-sm text-danger">Item ini belum memiliki brand; edit data item sebelum memesan.</p>}
              </div>
            );
          })}
        </section>
      )}

      <section className="overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-border text-xs uppercase tracking-wide text-text-muted"><th className="px-4 py-3">Parfum</th><th className="px-4 py-3">Dipesan</th><th className="px-4 py-3">Diterima</th><th className="px-4 py-3">Sisa</th><th className="px-4 py-3">Harga beli</th></tr></thead>
          <tbody>{order.items.map((item) => (
            <tr key={item.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 text-heading">{item.parfumName}{!item.parfumId && <span className="ml-2 text-xs text-text-muted">(parfum dihapus)</span>}</td>
              <td className="px-4 py-3 text-text-muted">{item.qtyOrdered}</td>
              <td className="px-4 py-3 text-text-muted">{item.qtyReceived}</td>
              <td className="px-4 py-3 text-text-muted">{item.qtyOrdered - item.qtyReceived}</td>
              <td className="px-4 py-3 text-text-muted">Rp{item.unitCost.toLocaleString("id-ID")}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      {order.note && <p className="text-sm text-text-muted">Catatan PO: {order.note}</p>}

      {receiptOpen && (
        <form onSubmit={submitReceipt} className="space-y-4 rounded-xl border border-border bg-background p-4 sm:p-6">
          <h2 className="text-lg font-medium text-heading">Penerimaan barang</h2>
          <p className="text-xs text-text-muted">ID permintaan: <code>{requestId}</code>. Pengiriman ulang form ini memakai ID yang sama.</p>
          <div className="space-y-3">
            {receiptItems.map((item, index) => (
              <label key={item.purchaseOrderItemId} className="grid gap-2 text-sm text-heading sm:grid-cols-[1fr_9rem] sm:items-center">
                <span>{item.parfumName} <span className="text-text-muted">(sisa {item.remaining})</span>{!item.canReceive && <span className="block text-xs text-danger">Parfum telah dihapus; penerimaan tidak dapat diproses.</span>}</span>
                <input aria-label={`Jumlah diterima untuk ${item.parfumName}`} type="number" min={1} max={item.remaining} step={1} value={item.qty} onChange={(event) => setReceiptItems((current) => current.map((row, i) => i === index ? { ...row, qty: event.target.value } : row))} className={inputClass} disabled={!item.canReceive} />
              </label>
            ))}
          </div>
          <label className="block max-w-2xl space-y-1 text-sm text-heading">Catatan penerimaan<textarea name="note" rows={2} maxLength={5000} className={inputClass} /></label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={busy}>Simpan penerimaan</Button>
            <Button type="button" variant="secondary" onClick={() => setReceiptOpen(false)} disabled={busy}>Tutup form</Button>
          </div>
        </form>
      )}

      <section aria-labelledby="receipts-title">
        <h2 id="receipts-title" className="mb-3 text-lg font-medium text-heading">Riwayat penerimaan</h2>
        {order.receipts.length === 0 ? <p className="text-sm text-text-muted">Belum ada barang diterima.</p> : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-background">
            {order.receipts.map((receipt) => (
              <li key={receipt.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                <span className="font-medium text-heading">{receipt.items.reduce((total, item) => total + item.qty, 0)} unit · {receipt.requestId}</span>
                <time className="text-text-muted" dateTime={receipt.receivedAt.toISOString()}>{receipt.receivedAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
