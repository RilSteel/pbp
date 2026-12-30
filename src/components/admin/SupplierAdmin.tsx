"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Supplier } from "@prisma/client";
import Button from "@/components/ui/Button";

export default function SupplierAdmin({ initialSuppliers }: { initialSuppliers: Supplier[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function addSupplier(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Supplier gagal disimpan.");
      formElement.reset();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Supplier gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleSupplier(supplier: Supplier) {
    setError("");
    try {
      const response = await fetch(`/api/admin/suppliers/${supplier.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !supplier.isActive }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Status supplier gagal diubah.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status supplier gagal diubah.");
    }
  }

  const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-heading focus:outline-none focus:ring-2 focus:ring-primary/30";
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-cormorant text-3xl text-heading">Supplier</h1>
        <p className="mt-1 text-sm text-text-muted">Daftar pemasok barang dan kontak pemesanan.</p>
      </header>

      <form onSubmit={addSupplier} className="space-y-4 rounded-xl border border-border bg-background p-4 sm:p-6">
        <h2 className="text-lg font-medium text-heading">Tambah supplier</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm text-heading">Nama *<input name="name" required minLength={2} maxLength={150} className={inputClass} /></label>
          <label className="space-y-1 text-sm text-heading">Nama kontak<input name="contactName" maxLength={150} className={inputClass} /></label>
          <label className="space-y-1 text-sm text-heading">Telepon<input name="phone" maxLength={40} className={inputClass} /></label>
          <label className="space-y-1 text-sm text-heading">Email<input name="email" type="email" className={inputClass} /></label>
          <label className="space-y-1 text-sm text-heading sm:col-span-2">Alamat<textarea name="address" rows={2} maxLength={5000} className={inputClass} /></label>
          <label className="space-y-1 text-sm text-heading sm:col-span-2">Catatan<textarea name="notes" rows={2} maxLength={5000} className={inputClass} /></label>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" isLoading={saving}>Simpan supplier</Button>
      </form>

      <section aria-labelledby="supplier-list-title">
        <h2 id="supplier-list-title" className="mb-3 text-lg font-medium text-heading">Daftar supplier</h2>
<ul className="space-y-3 md:hidden">
  {initialSuppliers.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">Belum ada supplier.</li>
  )}
  {initialSuppliers.map((supplier) => (
    <li key={supplier.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="min-w-0">
        <p className="font-medium text-heading break-words">{supplier.name}</p>
        <p className="text-xs text-text-muted break-all">{supplier.email ?? supplier.phone ?? "Kontak belum diisi"}</p>
        <p className="text-xs text-text-muted">{supplier.contactName ?? "—"} · {supplier.isActive ? "Aktif" : "Nonaktif"}</p>
      </div>
      <div className="flex justify-end border-t border-border pt-3">
        <Button size="sm" variant="secondary" onClick={() => void toggleSupplier(supplier)}>{supplier.isActive ? "Nonaktifkan" : "Aktifkan"}</Button>
      </div>
    </li>
  ))}
</ul>
        <div className="hidden md:block overflow-x-auto rounded-xl border border-border bg-background">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead><tr className="border-b border-border text-xs uppercase tracking-wide text-text-muted"><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Kontak</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              {initialSuppliers.map((supplier) => (
                <tr key={supplier.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3"><span className="font-medium text-heading">{supplier.name}</span><span className="block text-xs text-text-muted">{supplier.email ?? supplier.phone ?? "Kontak belum diisi"}</span></td>
                  <td className="px-4 py-3 text-text-muted">{supplier.contactName ?? "—"}</td>
                  <td className="px-4 py-3 text-heading">{supplier.isActive ? "Aktif" : "Nonaktif"}</td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => void toggleSupplier(supplier)}>{supplier.isActive ? "Nonaktifkan" : "Aktifkan"}</Button></td>
                </tr>
              ))}
              {initialSuppliers.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-text-muted">Belum ada supplier.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
