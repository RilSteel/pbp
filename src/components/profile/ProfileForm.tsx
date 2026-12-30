"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CldUploadWidget } from "next-cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import { getProfileImageFolder, isOwnProfileImageUrl, PROFILE_IMAGE_PUBLIC_ID } from "@/lib/profile-image";
import Button from "@/components/ui/Button";

type Props = {
  initialName: string;
  initialImage: string | null;
};

export default function ProfileForm({ initialName, initialImage }: Props) {
  const router = useRouter();
  const { data: session, status, update: updateSession } = useSession();
  const [name, setName] = useState(initialName);
  const [image, setImage] = useState(initialImage);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          ...(image !== initialImage ? { image } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal simpan profil.");

      await updateSession();
      router.refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal simpan profil.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby="profile-heading"
      className="rounded-2xl border border-border bg-background p-4 md:p-6 space-y-5 md:space-y-6"
    >
      <h2
        id="profile-heading"
        className="font-cormorant text-xl font-light text-heading pb-3 border-b border-border"
      >
        Profil Saya
      </h2>

      <div className="space-y-2">
        <span className="block text-xs uppercase tracking-wider text-text-muted">
          Foto Profil
        </span>
        <div className="flex items-center gap-4">
          {image && isSafeImageSrc(image) ? (
            <Image src={image} alt="" width={64} height={64} className="w-14 h-14 md:w-16 md:h-16 rounded-full object-cover border border-border" />
          ) : (
            <span className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-primary/20 flex items-center justify-center text-xl text-primary">
              {name.charAt(0).toUpperCase() || "?"}
            </span>
          )}
          {status === "authenticated" && session?.user?.id && <CldUploadWidget
            key={session.user.id}
            signatureEndpoint="/api/sign-cloudinary-params"
            options={{
              maxFiles: 1,
              sources: ["local", "camera"],
              croppingAspectRatio: 1,
              folder: getProfileImageFolder(session.user.id),
              publicId: PROFILE_IMAGE_PUBLIC_ID,
              resourceType: "image",
              clientAllowedFormats: ["jpg", "jpeg", "png", "webp"],
              maxFileSize: 5_000_000,
            }}
            onQueuesStart={() => { setIsUploading(true); setUploadError(null); setSaved(false); }}
            onQueuesEnd={() => setIsUploading(false)}
            onClose={() => setIsUploading(false)}
            onError={() => { setIsUploading(false); setUploadError("Gagal mengunggah foto. Coba lagi dengan JPG, PNG, atau WebP maksimal 5 MB."); }}
            onSuccess={(result) => {
              const info = result?.info;
              setIsUploading(false);
              if (info && typeof info === "object" && typeof info.secure_url === "string" &&
                  isOwnProfileImageUrl(info.secure_url, session.user.id, process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME)) {
                setImage(info.secure_url);
                setUploadError(null);
                setSaved(false);
              } else {
                setUploadError("Hasil unggahan foto tidak valid. Coba unggah ulang.");
              }
            }}
          >
            {({ open, isLoading }) => (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isLoading || isUploading || isSaving}
                aria-busy={isLoading || isUploading}
                onClick={() => {
                  setUploadError(null);
                  try { open(); } catch { setUploadError("Gagal membuka unggahan foto. Muat ulang halaman lalu coba lagi."); }
                }}
                className="px-4 py-2 text-sm font-medium rounded-full hover:border-primary hover:text-primary"
              >
                {isLoading ? "Memuat..." : isUploading ? "Mengunggah..." : "Ganti Foto"}
              </Button>
            )}
          </CldUploadWidget>}
        </div>
        <p className="text-xs text-text-muted">JPG, PNG, atau WebP, maksimal 5 MB.</p>
        {uploadError && <p role="alert" className="text-xs text-danger mt-2">{uploadError}</p>}
      </div>

      <div>
        <label htmlFor="profile-name" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Nama Tampilan
        </label>
        <input
          id="profile-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={50}
          className="w-full min-h-11 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <div className="flex items-center gap-4 pt-2">
        <Button variant="primary" className="w-full sm:w-auto px-6 py-3 text-sm font-medium rounded-full hover:bg-primary disabled:opacity-40" disabled={isSaving || isUploading || name.trim().length === 0} type="submit">
          {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
        {saved && <span className="text-xs text-primary">Tersimpan!</span>}
        {error && <span role="alert" className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}