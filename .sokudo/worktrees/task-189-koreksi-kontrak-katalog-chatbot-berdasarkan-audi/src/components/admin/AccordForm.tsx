"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

type Props = {
  initial?: { id: string; name: string };
};

export default function AccordForm({ initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(
        isEdit ? `/api/admin/accords/${initial!.id}` : "/api/admin/accords",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim() }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan.");
      router.push("/admin/accords");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-5">
      <div>
        <label htmlFor="accord-name" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Nama Accord
        </label>
        <input
          id="accord-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 bg-background/95 backdrop-blur border-t border-border flex items-center gap-4 z-10">
        <Button
          type="submit"
          variant="primary"
          disabled={saving}
        >
          {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Accord"}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
