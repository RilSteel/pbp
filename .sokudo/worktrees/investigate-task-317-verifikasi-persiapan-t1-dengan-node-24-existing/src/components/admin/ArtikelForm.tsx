"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { CldUploadWidget } from "next-cloudinary";
import { slugify, isSafeImageSrc } from "@/lib/format";
import { cldUrl } from "@/lib/cloudinary";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, Plus, Trash2 } from "lucide-react";

type ArtikelContentBlockForm = {
  type: "PARAGRAPH" | "HEADING" | "CALLOUT";
  text: string;
};

type ArtikelFormData = {
  id?: string;
  title: string;
  tag: string;
  author: string;
  readTime: string;
  excerpt: string;
  imageUrl: string | null;
  large: boolean;
  content: ArtikelContentBlockForm[];
};

type Props = {
  initial?: ArtikelFormData;
};

const EMPTY: ArtikelFormData = {
  title: "",
  tag: "Edukasi",
  author: "Tim Redaksi",
  readTime: "5 menit baca",
  excerpt: "",
  imageUrl: null,
  large: false,
  content: [],
};

const TAG_OPTIONS = ["Edukasi", "Panduan Pemula", "Panduan", "Rekomendasi", "Review"];

const BLOCK_TYPES: { value: ArtikelContentBlockForm["type"]; label: string }[] = [
  { value: "PARAGRAPH", label: "Paragraf" },
  { value: "HEADING", label: "Heading" },
  { value: "CALLOUT", label: "Callout" },
];

export default function ArtikelForm({ initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState<ArtikelFormData>(initial ?? EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  function update<K extends keyof ArtikelFormData>(key: K, value: ArtikelFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function updateBlock(i: number, patch: Partial<ArtikelContentBlockForm>) {
    setForm((f) => ({
      ...f,
      content: f.content.map((b, idx) => (idx === i ? { ...b, ...patch } : b)),
    }));
  }

  function removeBlock(i: number) {
    setForm((f) => ({ ...f, content: f.content.filter((_, idx) => idx !== i) }));
  }

  function addBlock() {
    setForm((f) => ({
      ...f,
      content: [...f.content, { type: "PARAGRAPH", text: "" }],
    }));
  }

  function moveBlock(i: number, dir: -1 | 1) {
    setForm((f) => {
      const j = i + dir;
      if (j < 0 || j >= f.content.length) return f;
      const content = [...f.content];
      [content[i], content[j]] = [content[j], content[i]];
      return { ...f, content };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    const content = form.content
      .map((b) => ({ ...b, text: b.text.trim() }))
      .filter((b) => b.text.length > 0);

    const payload = { ...form, content, slug: slugify(form.title) };

    try {
      const res = await fetch(
        isEdit ? `/api/admin/artikel/${initial!.id}` : "/api/admin/artikel",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan.");
      router.push("/admin/artikel");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
      <div>
        <label className="block text-xs uppercase tracking-wider text-text-muted mb-2">
          Foto Sampul
        </label>
        <div className="flex items-center gap-4">
          {isSafeImageSrc(form.imageUrl) ? (
            <Image src={cldUrl(form.imageUrl, 96)} alt="" width={80} height={80} className="w-20 h-20 rounded-xl object-cover border border-border" />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-primary/10 flex items-center justify-center text-2xl text-text-muted">
              ?
            </div>
          )}
          <CldUploadWidget
            signatureEndpoint="/api/sign-cloudinary-params"
            options={{
              maxFiles: 1,
              sources: ["local", "url"],
              cropping: true,
              croppingAspectRatio: 16 / 9,
              croppingShowBackButton: true,
              croppingShowDimensions: true,
              resourceType: "image",
              clientAllowedFormats: ["jpg", "jpeg", "png", "webp"],
              maxImageFileSize: 10_000_000,
              folder: "fanatic-fragrance",
            }}
            onSuccess={(result) => {
              const info = result?.info;
              if (
                info &&
                typeof info === "object" &&
                "secure_url" in info &&
                typeof info.secure_url === "string"
              ) {
                update("imageUrl", info.secure_url);
              } else {
                toast.error("File yang diupload bukan gambar — coba foto JPG/PNG/WebP.");
              }
            }}
          >
            {({ open }) => (
              <Button
                type="button"
                onClick={() => open()}
                variant="secondary"
                className="px-4 py-2 text-sm font-medium rounded-full"
              >
                {form.imageUrl ? "Ganti Foto" : "Upload Foto"}
              </Button>
            )}
          </CldUploadWidget>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="col-span-2">
          <label htmlFor="art-title" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Judul
          </label>
          <input
            id="art-title"
            required
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="art-tag" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Tag
          </label>
          <select
            id="art-tag"
            value={form.tag}
            onChange={(e) => update("tag", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            {TAG_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="art-author" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Penulis
          </label>
          <input
            id="art-author"
            value={form.author}
            onChange={(e) => update("author", e.target.value)}
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="art-read-time" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Estimasi Waktu Baca
          </label>
          <input
            id="art-read-time"
            value={form.readTime}
            onChange={(e) => update("readTime", e.target.value)}
            placeholder="5 menit baca"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2 pt-6">
          <input
            id="large"
            type="checkbox"
            checked={form.large}
            onChange={(e) => update("large", e.target.checked)}
            className="w-4 h-4"
          />
          <label htmlFor="large" className="text-sm text-heading">
            Tampilkan sebagai kartu besar di homepage
          </label>
        </div>

        <div className="col-span-2">
          <label htmlFor="art-excerpt" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
            Ringkasan (excerpt)
          </label>
          <textarea
            id="art-excerpt"
            required
            rows={4}
            value={form.excerpt}
            onChange={(e) => update("excerpt", e.target.value)}
            placeholder="Muncul di listing artikel, sebelum orang klik ke halaman detail"
            className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary resize-none"
          />
        </div>
      </div>

      <div className="pt-2">
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs uppercase tracking-wider text-text-muted">
            Konten Artikel
          </label>
          {form.content.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-heading hover:underline min-h-[44px]"
            >
              <Eye size={13} />
              {showPreview ? "Sembunyikan" : "Pratinjau"}
            </button>
          )}
        </div>
        <p className="text-xs text-text-muted mb-3">
          Tersusun dari blok: paragraf, heading, dan callout. Urutan bisa diubah dengan panah.
        </p>

        {form.content.length === 0 && (
          <p className="text-sm text-text-muted border border-dashed border-border rounded-xl px-4 py-6 text-center">
            Belum ada konten. Tambahkan blok pertama di bawah.
          </p>
        )}

        <div className="space-y-3">
          {form.content.map((block, i) => (
            <div key={i} className="border border-border rounded-xl overflow-hidden bg-surface">
              <div className="flex items-center gap-1 border-b border-border px-3 py-2">
                <select
                  value={block.type}
                  onChange={(e) => updateBlock(i, { type: e.target.value as ArtikelContentBlockForm["type"] })}
                  className="border border-border rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-primary"
                >
                  {BLOCK_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveBlock(i, -1)}
                    disabled={i === 0}
                    title="Naikkan"
                    aria-label="Naikkan blok"
                    className="p-1.5 rounded-lg text-text-muted hover:text-heading hover:bg-border/40 disabled:opacity-30 disabled:pointer-events-none min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(i, 1)}
                    disabled={i === form.content.length - 1}
                    title="Turunkan"
                    aria-label="Turunkan blok"
                    className="p-1.5 rounded-lg text-text-muted hover:text-heading hover:bg-border/40 disabled:opacity-30 disabled:pointer-events-none min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(i)}
                    title="Hapus blok"
                    aria-label="Hapus blok"
                    className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <textarea
                required
                rows={block.type === "PARAGRAPH" ? 4 : 2}
                value={block.text}
                onChange={(e) => updateBlock(i, { text: e.target.value })}
                placeholder={block.type === "PARAGRAPH" ? "Tulis paragraf..." : block.type === "HEADING" ? "Tulis judul bagian..." : "Tulis callout / highlight..."}
                className="w-full bg-transparent px-4 py-3 text-sm focus:outline-none resize-y"
              />
            </div>
          ))}
        </div>

          <Button
            type="button"
            onClick={addBlock}
            variant="secondary"
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full"
          >
          <Plus size={14} />
          Tambah Blok
        </Button>
      </div>

      {showPreview && form.content.length > 0 && (
        <div className="border border-border rounded-2xl bg-background">
          <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary border-b border-border px-5 py-3">
            Pratinjau
          </div>
          <div className="px-5 py-4">
            {form.content.map((block, i) => {
              if (block.type === "PARAGRAPH") {
                return (
                  <p key={i} className="text-base leading-relaxed text-text-muted mb-4">
                    {block.text}
                  </p>
                );
              }
              if (block.type === "HEADING") {
                return (
                  <h2 key={i} className="font-[family-name:var(--font-cormorant)] text-2xl font-light text-heading mt-8 mb-3">
                    {block.text}
                  </h2>
                );
              }
              return (
                <div key={i} className="bg-surface border-l-4 border-primary rounded-r-xl px-5 py-3 my-4">
                  <p className="text-sm leading-relaxed text-text-main">{block.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 bg-background/95 backdrop-blur border-t border-border flex items-center gap-4 z-10">
        <Button
          type="submit"
          disabled={isSaving}
          variant="primary"
        >
          {isSaving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Artikel"}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
