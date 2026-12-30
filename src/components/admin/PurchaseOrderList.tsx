"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

type SupplierOption = { id: string; name: string };
type BrandOption = { id: string; name: string };
type ParfumOption = { id: string; name: string; brandId: string };
type PurchaseOrderRow = {
  id: string;
  poNumber: string;
  status: string;
  createdAt: Date;
  supplier: SupplierOption;
  items: Array<{
    id: string;
    parfumName: string;
    qtyOrdered: number;
    qtyReceived: number;
    unitCost: number;
  }>;
};
type ItemDraft = {
  brandId: string;
  parfumId: string;
  parfumName: string;
  query: string;
  qtyOrdered: string;
  unitCost: string;
};
const emptyItem = (): ItemDraft => ({
  brandId: "",
  parfumId: "",
  parfumName: "",
  query: "",
  qtyOrdered: "1",
  unitCost: "1",
});

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ORDERED: "Dipesan",
  PARTIALLY_RECEIVED: "Diterima sebagian",
  RECEIVED: "Diterima",
  CANCELLED: "Batal",
};

export default function PurchaseOrderList({
  initialOrders,
  suppliers,
  brands,
  parfums,
}: {
  initialOrders: PurchaseOrderRow[];
  suppliers: SupplierOption[];
  brands: BrandOption[];
  parfums: ParfumOption[];
}) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [items, setItems] = useState<ItemDraft[]>([emptyItem()]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inputClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-heading focus:outline-none focus:ring-2 focus:ring-primary/30";

  function updateItem(index: number, field: keyof ItemDraft, value: string) {
    setItems((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  async function createDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          note: note.trim() || undefined,
          items: items.map((item) => ({
            brandId: item.brandId,
            ...(item.parfumId
              ? { parfumId: item.parfumId }
              : { parfumName: item.parfumName }),
            qtyOrdered: Number(item.qtyOrdered),
            unitCost: Number(item.unitCost),
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "PO gagal dibuat.");
      router.push(`/admin/purchase-orders/${result.id}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PO gagal dibuat.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-cormorant text-3xl text-heading">
          Purchase orders
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Buat pesanan pemasok dan pantau penerimaan stok.
        </p>
      </header>

      <form
        onSubmit={createDraft}
        className="space-y-4 rounded-xl border border-border bg-background p-4 sm:p-6"
      >
        <h2 className="text-lg font-medium text-heading">Buat PO draft</h2>
        {suppliers.length === 0 ? (
          <p className="text-sm text-text-muted">
            Tambahkan supplier aktif sebelum membuat PO.{" "}
            <Link className="underline" href="/admin/suppliers">
              Kelola supplier
            </Link>
          </p>
        ) : (
          <>
            <label className="block max-w-md space-y-1 text-sm text-heading">
              Supplier
              <select
                required
                value={supplierId}
                onChange={(event) => setSupplierId(event.target.value)}
                className={inputClass}
              >
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_auto] sm:items-end"
                >
                  <div className="space-y-3">
                    <label className="block space-y-1 text-sm text-heading">
                      Brand
                      <select
                        required
                        value={item.brandId}
                        onChange={(event) =>
                          setItems((current) =>
                            current.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    brandId: event.target.value,
                                    parfumId: "",
                                    parfumName: "",
                                    query: "",
                                  }
                                : row,
                            ),
                          )
                        }
                        className={inputClass}
                      >
                        <option value="">Pilih brand</option>
                        {brands.map((brand) => (
                          <option key={brand.id} value={brand.id}>
                            {brand.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1 text-sm text-heading">
                      Cari parfum katalog atau ketik nama parfum baru
                      <input
                        type="search"
                        maxLength={200}
                        value={
                          item.parfumId
                            ? (parfums.find(
                                (parfum) => parfum.id === item.parfumId,
                              )?.name ?? item.parfumName)
                            : item.query
                        }
                        onChange={(event) =>
                          setItems((current) =>
                            current.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    parfumId: "",
                                    parfumName: "",
                                    query: event.target.value,
                                  }
                                : row,
                            ),
                          )
                        }
                        className={inputClass}
                        disabled={!item.brandId}
                        placeholder={
                          item.brandId
                            ? "Cari nama parfum…"
                            : "Pilih brand terlebih dahulu"
                        }
                      />
                    </label>
                    {item.parfumId ? (
                      <p className="text-xs text-text-muted">
                        Parfum katalog dipilih.
                      </p>
                    ) : item.brandId && item.query.trim() ? (
                      <div className="space-y-2">
                        {parfums
                          .filter(
                            (parfum) =>
                              parfum.brandId === item.brandId &&
                              parfum.name
                                .toLocaleLowerCase("id-ID")
                                .includes(
                                  item.query.trim().toLocaleLowerCase("id-ID"),
                                ),
                          )
                          .slice(0, 8)
                          .map((parfum) => (
                            <Button
                              key={parfum.id}
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="block w-full text-left"
                              onClick={() =>
                                setItems((current) =>
                                  current.map((row, i) =>
                                    i === index
                                      ? {
                                          ...row,
                                          parfumId: parfum.id,
                                          parfumName: parfum.name,
                                          query: parfum.name,
                                        }
                                      : row,
                                  ),
                                )
                              }
                            >
                              {parfum.name}{" "}
                              <span className="text-xs text-text-muted">
                                · katalog
                              </span>
                            </Button>
                          ))}
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setItems((current) =>
                              current.map((row, i) =>
                                i === index
                                  ? {
                                      ...row,
                                      parfumId: "",
                                      parfumName: row.query.trim(),
                                    }
                                  : row,
                              ),
                            )
                          }
                        >
                          Gunakan “{item.query.trim()}” sebagai nama manual
                        </Button>
                        {item.parfumName && (
                          <p className="text-xs text-text-muted">
                            Nama manual: {item.parfumName}
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                  <label className="space-y-1 text-sm text-heading">
                    Jumlah
                    <input
                      type="number"
                      required
                      min={1}
                      step={1}
                      value={item.qtyOrdered}
                      onChange={(event) =>
                        updateItem(index, "qtyOrdered", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="space-y-1 text-sm text-heading">
                    Harga beli / unit (Rp)
                    <input
                      type="number"
                      required
                      min={1}
                      step={1}
                      value={item.unitCost}
                      onChange={(event) =>
                        updateItem(index, "unitCost", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>
                  {items.length > 1 && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setItems((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Hapus
                    </Button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setItems((current) => [...current, emptyItem()])}
              >
                Tambah item
              </Button>
            </div>
            <label className="block max-w-2xl space-y-1 text-sm text-heading">
              Catatan
              <textarea
                rows={2}
                maxLength={5000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className={inputClass}
              />
            </label>
            {brands.length === 0 && (
              <p className="text-sm text-text-muted">
                Belum ada brand. Tambahkan brand sebelum membuat item PO.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <Button
              type="submit"
              isLoading={saving}
              disabled={
                brands.length === 0 ||
                items.some(
                  (item) =>
                    !item.brandId ||
                    (!item.parfumId && !item.parfumName.trim()),
                )
              }
            >
              Simpan draft
            </Button>
          </>
        )}
      </form>

      <section aria-labelledby="purchase-orders-title">
        <h2
          id="purchase-orders-title"
          className="mb-3 text-lg font-medium text-heading"
        >
          Riwayat PO
        </h2>
        <ul className="space-y-3 md:hidden">
          {initialOrders.length === 0 && (
            <li className="rounded-xl border border-border bg-background p-4 text-sm text-text-muted">
              Belum ada purchase order.
            </li>
          )}
          {initialOrders.map((order) => (
            <li
              key={order.id}
              className="rounded-xl border border-border bg-background p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-heading break-all">
                    {order.poNumber}
                  </p>
                  <p className="text-sm text-text-muted">
                    {order.supplier?.name ?? "-"}
                  </p>
                </div>
                <span className="shrink-0 text-xs uppercase tracking-wide text-text-muted">
                  {order.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-text-muted">
                {order.items?.length ?? 0} item
              </p>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-xl border border-border bg-background md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-text-muted">
                <th className="px-4 py-3">Nomor</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Detail</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {initialOrders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-4 py-3 font-medium text-heading">
                    {order.poNumber}
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {order.supplier.name}
                  </td>
                  <td className="px-4 py-3 text-heading">
                    {STATUS_LABELS[order.status] ?? order.status}
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {order.items.length} item
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/admin/purchase-orders/${order.id}`}>
                        Buka
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
              {initialOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-text-muted"
                  >
                    Belum ada purchase order.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
