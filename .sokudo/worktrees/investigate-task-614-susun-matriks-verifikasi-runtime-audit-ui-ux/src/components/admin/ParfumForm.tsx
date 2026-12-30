"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { CldUploadWidget } from "next-cloudinary";
import { slugify, isSafeImageSrc } from "@/lib/format";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type Brand = { id: string; name: string };

type ParfumFormData = {
  id?: string;
  name: string;
  brandId: string;
  gender: "UNISEX" | "PRIA" | "WANITA";
  concentration: string;
  sillage: string;
  projection: string;
  longevityLabel: string;
  year: number | null;
  description: string;
  dupeInfo: string;
  price: string;
  volume: string;
  weightGram: string;
  stock: string;
  imageUrl: string | null;
};

type Props = {
  brands: Brand[];
  initial?: ParfumFormData;
};

const EMPTY: ParfumFormData = {
  name: "",
  brandId: "",
  gender: "UNISEX",
  concentration: "",
  sillage: "",
  projection: "",
  longevityLabel: "",
  year: null,
  description: "",
  dupeInfo: "",
  price: "",
  volume: "",
  weightGram: "1000",
  stock: "10",
  imageUrl: null,
};

export default function ParfumForm({ brands, initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState<ParfumFormData>(initial ?? EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRemoveImageOpen, setIsRemoveImageOpen] = useState(false);

  function update<K extends keyof ParfumFormData>(key: K, value: ParfumFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    const { stock: _stockOmitted, ...formWithoutStock } = form;
    void _stockOmitted;
    const payload = {
      ...formWithoutStock,
      slug: slugify(form.name),
      year: form.year || null,
      dupeInfo: form.dupeInfo.trim() || null,
      price: form.price ? Number(form.price) : null,
      volume: form.volume ? Number(form.volume) : null,
      weightGram: form.weightGram ? Number(form.weightGram) : 1000,
      ...(isEdit ? {} : { stock: Math.max(0, Math.floor(Number(form.stock) || 0)) }),
    };

    try {
      const res = await fetch(
        isEdit ? `/api/admin/parfum/${initial!.id}` : "/api/admin/parfum",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan.");
      router.push("/admin/parfum");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
      <div>
        <label className="block text-xs uppercase tracking-wider text-text-muted mb-2">
          Foto Produk
        </label>
        <div className="flex flex-wrap items-center gap-4">
          {isSafeImageSrc(form.imageUrl) ? (
            <Image src={form.imageUrl} alt="" width={80} height={80} className="w-20 h-20 rounded-xl object-cover border border-border" />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-primary/10 flex items-center justify-center text-2xl text-text-muted">
              ?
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
              onClick={() => setIsRemoveImageOpen(true)}
              variant="danger"
              size="sm"
            >
              Hapus Foto
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="pf-name" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Nama Parfum
          </label>
          <input
            id="pf-name"
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="pf-brand" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Brand
          </label>
          <select
            id="pf-brand"
            required
            value={form.brandId}
            onChange={(e) => update("brandId", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">Pilih brand...</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pf-gender" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Gender
          </label>
          <select
            id="pf-gender"
            value={form.gender}
            onChange={(e) => update("gender", e.target.value as ParfumFormData["gender"])}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="UNISEX">Unisex</option>
            <option value="PRIA">Pria</option>
            <option value="WANITA">Wanita</option>
          </select>
        </div>

        <div>
          <label htmlFor="pf-concentration" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Konsentrasi
          </label>
          <select
            id="pf-concentration"
            value={form.concentration}
            onChange={(e) => update("concentration", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">— belum diketahui —</option>
            <option value="Parfum (Extrait de Parfum): 20–40%">Parfum (Extrait de Parfum): 20–40%</option>
            <option value="Perfume Oil: 15–30%">Perfume Oil: 15–30%</option>
            <option value="Eau de Parfum (EDP): 10–20%">Eau de Parfum (EDP): 10–20%</option>
            <option value="Eau de Toilette (EDT): 5–15%">Eau de Toilette (EDT): 5–15%</option>
            <option value="Eau de Cologne (EDC): 2–4%">Eau de Cologne (EDC): 2–4%</option>
            <option value="Eau Fraiche: 1–3%">Eau Fraiche: 1–3%</option>
          </select>
        </div>

        <div>
          <label htmlFor="pf-sillage" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Sillage
          </label>
          <select
            id="pf-sillage"
            value={form.sillage}
            onChange={(e) => update("sillage", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">— belum diketahui —</option>
            <option value="Sedang">Sedang</option>
            <option value="Kuat">Kuat</option>
            <option value="Sangat Kuat">Sangat Kuat</option>
          </select>
        </div>

        <div>
          <label htmlFor="pf-projection" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Projection
          </label>
          <select
            id="pf-projection"
            value={form.projection}
            onChange={(e) => update("projection", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">— belum diketahui —</option>
            <option value="Sedang">Sedang</option>
            <option value="Kuat">Kuat</option>
            <option value="Sangat Kuat">Sangat Kuat</option>
          </select>
        </div>

        <div>
          <label htmlFor="pf-longevity" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Daya Tahan
          </label>
          <select
            id="pf-longevity"
            value={form.longevityLabel}
            onChange={(e) => update("longevityLabel", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">— belum diketahui —</option>
            <option value="Sangat Singkat (1–3 jam)">Sangat Singkat (1–3 jam)</option>
            <option value="Singkat (3–5 jam)">Singkat (3–5 jam)</option>
            <option value="Sedang (5–8 jam)">Sedang (5–8 jam)</option>
            <option value="Tahan Lama (8–12 jam)">Tahan Lama (8–12 jam)</option>
            <option value="Sangat Tahan Lama (12+ jam)">Sangat Tahan Lama (12+ jam)</option>
          </select>
        </div>

        <div>
          <label htmlFor="pf-year" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Tahun Rilis (opsional)
          </label>
          <input
            id="pf-year"
            type="number"
            value={form.year ?? ""}
            onChange={(e) => update("year", e.target.value ? Number(e.target.value) : null)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="pf-description" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Deskripsi
          </label>
          <textarea
            id="pf-description"
            required
            rows={4}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary resize-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="pf-dupe" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Dupe Info (opsional — mis. &quot;Sering dibandingkan dengan Baccarat Rouge 540&quot;)
          </label>
          <input
            id="pf-dupe"
            value={form.dupeInfo}
            onChange={(e) => update("dupeInfo", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="pf-price" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Harga (opsional — Rupiah)
          </label>
          <input
            id="pf-price"
            type="number"
            min="0"
            value={form.price}
            onChange={(e) => update("price", e.target.value)}
            placeholder="250000"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="pf-volume" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Volume (opsional — ml)
          </label>
          <input
            id="pf-volume"
            type="number"
            min="0"
            value={form.volume}
            onChange={(e) => update("volume", e.target.value)}
            placeholder="100"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="pf-weight" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Berat paket (gram — buat ongkir)
          </label>
          <input
            id="pf-weight"
            type="number"
            min="1"
            max="50000"
            step="1"
            required
            value={form.weightGram}
            onChange={(e) => update("weightGram", e.target.value)}
            placeholder="1000"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="pf-stock" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Stok{isEdit ? " (lihat Penyesuaian stok di bawah)" : ""}
          </label>
          <input
            id="pf-stock"
            type="number"
            min="0"
            step="1"
            required
            value={isEdit ? (initial?.stock ?? form.stock) : form.stock}
            onChange={(e) => {
              if (!isEdit) update("stock", e.target.value);
            }}
            placeholder="10"
            readOnly={isEdit}
            disabled={isEdit}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary disabled:opacity-60"
          />
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 bg-background/95 backdrop-blur border-t border-border flex items-center gap-4 z-10">
        <Button
          type="submit"
          disabled={isSaving}
          variant="primary"
        >
          {isSaving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Parfum"}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>

      </form>

      <ConfirmDialog
        open={isRemoveImageOpen}
        title="Hapus foto parfum?"
        message="Foto akan dikosongkan dari parfum ini setelah perubahan disimpan."
        confirmLabel="Hapus Foto"
        onCancel={() => setIsRemoveImageOpen(false)}
        onConfirm={() => {
          update("imageUrl", null);
          setIsRemoveImageOpen(false);
        }}
      />
    </>
  );
}
