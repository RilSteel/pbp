"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { slugify } from "@/lib/format";

type Props = {
  initial?: { id: string; name: string; slug: string };
};

export default function BrandForm({ initial }: Props) {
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
        isEdit ? `/api/admin/brands/${initial!.id}` : "/api/admin/brands",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim() }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan.");
      router.push("/admin/brands");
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
        <label htmlFor="brand-name" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Nama Brand
        </label>
        <input
          id="brand-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
        />
        <p className="text-xs text-text-muted mt-1">
          Slug: <code className="bg-surface px-1 rounded">{slugify(name || "-")}</code>
        </p>
      </div>

      <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 bg-background/95 backdrop-blur border-t border-border flex items-center gap-4 z-10">
        <Button
          type="submit"
          disabled={saving}
          variant="primary"
        >
          {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Brand"}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
