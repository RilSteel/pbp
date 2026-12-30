"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { CldUploadWidget } from "next-cloudinary";
import { isSafeImageSrc } from "@/lib/format";

type NoteFormData = {
  id?: string;
  label: string;
  emoji: string;
  imageUrl: string | null;
  category: string;
  description: string;
  color: string;
  accent: string;
};

type Props = {
  initial?: NoteFormData;
};

const CATEGORY_OPTIONS = [
  "Floral", "Woody", "Citrus", "Spicy", "Gourmand", "Aquatic", "Resinous", "Fruity", "Aromatic",
];

const COLOR_PRESETS = [
  { name: "Kuning", color: "bg-yellow-50 border-yellow-100", accent: "#C4944A" },
  { name: "Oranye", color: "bg-orange-50 border-orange-100", accent: "#C48A3A" },
  { name: "Merah", color: "bg-danger/10 border-red-100", accent: "#C4744A" },
  { name: "Pink", color: "bg-pink-50 border-pink-100", accent: "#D49AAA" },
  { name: "Ungu", color: "bg-purple-50 border-purple-100", accent: "#9A8ABA" },
  { name: "Biru", color: "bg-blue-50 border-blue-100", accent: "#6A9ABA" },
  { name: "Hijau", color: "bg-green-50 border-green-100", accent: "#6A9A6A" },
  { name: "Lime", color: "bg-lime-50 border-lime-100", accent: "#8AAA4A" },
  { name: "Amber", color: "bg-amber-50 border-amber-100", accent: "#A4744A" },
  { name: "Coklat", color: "bg-stone-50 border-stone-100", accent: "#7A6A5A" },
  { name: "Abu-abu", color: "bg-slate-50 border-slate-100", accent: "#9AA4B4" },
];

const EMPTY: NoteFormData = {
  label: "",
  emoji: "✨",
  imageUrl: null,
  category: "Floral",
  description: "",
  color: COLOR_PRESETS[0].color,
  accent: COLOR_PRESETS[0].accent,
};

export default function NoteForm({ initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState<NoteFormData>(initial ?? EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof NoteFormData>(key: K, value: NoteFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function applyPreset(preset: (typeof COLOR_PRESETS)[number]) {
    setForm((f) => ({ ...f, color: preset.color, accent: preset.accent }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(
        isEdit ? `/api/admin/notes/${initial!.id}` : "/api/admin/notes",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan.");
      router.push("/admin/notes");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-5">
      <div>
        <label className="block text-xs uppercase tracking-wider text-text-muted mb-2">
          Foto Note
        </label>
        <div className="flex items-center gap-4">
          {isSafeImageSrc(form.imageUrl) ? (
            <Image src={form.imageUrl} alt="" width={80} height={80} className="w-20 h-20 rounded-xl object-cover border border-border" />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-primary/10 flex items-center justify-center text-2xl text-text-muted">
              {form.emoji}
            </div>
          )}
          <CldUploadWidget
            signatureEndpoint="/api/sign-cloudinary-params"
            options={{
              maxFiles: 1,
              sources: ["local", "camera"],
              clientAllowedFormats: ["jpg", "jpeg", "png", "webp"],
              maxImageFileSize: 10_000_000,
            }}
            onSuccess={(result) => {
              const info = result?.info;
              if (info && typeof info === "object" && "secure_url" in info) {
                update("imageUrl", info.secure_url as string);
              }
            }}
          >
            {({ open }) => (
              <Button
                type="button"
                onClick={() => open()}
                variant="secondary"
                className="px-4 py-2.5 text-sm font-medium rounded-full hover:border-primary hover:text-primary transition-colors"
              >
                {form.imageUrl ? "Ganti Foto" : "Upload Foto"}
              </Button>
            )}
          </CldUploadWidget>
          {form.imageUrl && (
            <Button
              type="button"
              onClick={() => update("imageUrl", null)}
              className="text-xs text-text-muted hover:text-primary bg-transparent border-none cursor-pointer"
            >
              Hapus
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="note-label" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Nama Note
          </label>
          <input
            id="note-label"
            required
            value={form.label}
            onChange={(e) => update("label", e.target.value)}
            placeholder="mis. Bergamot, Oud, Vanilla"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="note-emoji" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Emoji
          </label>
          <input
            id="note-emoji"
            value={form.emoji}
            onChange={(e) => update("emoji", e.target.value)}
            maxLength={4}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div className="col-span-2">
          <label htmlFor="note-category" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Kategori
          </label>
          <select
            id="note-category"
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="col-span-2">
          <label className="block text-xs uppercase tracking-wider text-text-muted mb-2">
            Warna Kartu
          </label>
          <div className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((preset) => {
              const active = form.color === preset.color && form.accent === preset.accent;
              return (
                <Button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    active ? "border-primary" : "border-border hover:border-primary"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: preset.accent }}
                  />
                  {preset.name}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="col-span-2">
          <label htmlFor="note-description" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Deskripsi
          </label>
          <textarea
            id="note-description"
            required
            rows={3}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Aroma seperti apa, cocok buat konteks apa"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary resize-none"
          />
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 bg-background/95 backdrop-blur border-t border-border flex items-center gap-4 z-10">
        <Button
          type="submit"
          disabled={isSaving}
          variant="primary"
        >
          {isSaving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Note"}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
