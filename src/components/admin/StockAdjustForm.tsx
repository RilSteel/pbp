"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

type Props = {
  parfumId: string;
  currentStock: number;
};

export default function StockAdjustForm({ parfumId, currentStock }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"delta" | "target">("delta");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const value = Number(amount);
    const body =
      mode === "delta"
        ? { mode, delta: value, reason }
        : { mode, targetStock: value, reason };

    try {
      const res = await fetch(`/api/admin/parfum/${parfumId}/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan penyesuaian.");
      setAmount("");
      setReason("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan penyesuaian.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-4">
      <p className="text-sm text-text-muted">Stok saat ini: {currentStock}</p>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-heading">
          <input
            type="radio"
            name="adjust-mode"
            value="delta"
            checked={mode === "delta"}
            onChange={() => setMode("delta")}
          />
          Ubah sebesar
        </label>
        <label className="flex items-center gap-2 text-sm text-heading">
          <input
            type="radio"
            name="adjust-mode"
            value="target"
            checked={mode === "target"}
            onChange={() => setMode("target")}
          />
          Set ke jumlah
        </label>
      </div>

      <div>
        <label htmlFor="stock-adjust-amount" className="block text-sm text-heading mb-1">
          {mode === "delta"
            ? "Selisih (boleh negatif, mis. -2 atau 5)"
            : "Jumlah stok baru"}
        </label>
        <input
          id="stock-adjust-amount"
          type="number"
          step="1"
          required
          {...(mode === "target" ? { min: 0 } : {})}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={mode === "delta" ? "mis. 5 atau -2" : "mis. 20"}
          className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label htmlFor="stock-adjust-reason" className="block text-sm text-heading mb-1">
          Alasan (minimal 10 karakter)
        </label>
        <textarea
          id="stock-adjust-reason"
          rows={3}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="mis. Koreksi hasil opname gudang akhir bulan"
          className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary resize-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}

      <Button type="submit" disabled={saving}>
        {saving ? "Menyimpan..." : "Simpan penyesuaian"}
      </Button>
    </form>
  );
}
