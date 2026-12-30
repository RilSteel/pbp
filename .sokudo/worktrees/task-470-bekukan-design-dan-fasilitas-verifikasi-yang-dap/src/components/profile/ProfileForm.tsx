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
  initialWebsite: string | null;
  email: string | null;
};

const WEBSITE_ERROR = "Website harus URL http/https yang valid.";

function isValidWebsite(value: string) {
  if (value.length > 200) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.length > 0;
  } catch {
    return false;
  }
}

export default function ProfileForm({ initialName, initialImage, initialWebsite, email }: Props) {
  const router = useRouter();
  const { data: session, status, update: updateSession } = useSession();
  const [name, setName] = useState(initialName);
  const [image, setImage] = useState(initialImage);
  const [website, setWebsite] = useState(initialWebsite ?? "");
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

    const websiteValue = website === "" ? null : website;
    if (websiteValue !== null && !isValidWebsite(websiteValue)) {
      setError(WEBSITE_ERROR);
      setIsSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          ...(image !== initialImage ? { image } : {}),
          ...(websiteValue !== initialWebsite ? { website: websiteValue } : {}),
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
    <form onSubmit={handleSubmit} className="bg-background border border-border rounded-2xl p-6 space-y-5">
      <div>
        <label className="block text-xs uppercase tracking-wider text-text-muted mb-2">
          Foto Profil
        </label>
        <div className="flex items-center gap-4">
          {image && isSafeImageSrc(image) ? (
            <Image src={image} alt="" width={64} height={64} className="w-16 h-16 rounded-full object-cover border border-border" />
          ) : (
            <span className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-xl text-primary">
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
          className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label htmlFor="profile-website" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Website
        </label>
        <input
          id="profile-website"
          type="url"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          maxLength={200}
          placeholder="https://contoh.com"
          aria-describedby="profile-website-help"
          className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
        />
        <p id="profile-website-help" className="text-[0.7rem] text-text-muted mt-1">
          Opsional. Gunakan alamat lengkap dengan http:// atau https://.
        </p>
      </div>

      <div>
        <label htmlFor="profile-email" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Email
        </label>
        <input
          id="profile-email"
          disabled
          value={email ?? ""}
          className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-surface text-text-muted cursor-not-allowed"
        />
        <p className="text-[0.7rem] text-text-muted mt-1">
          Email gak bisa diubah — nempel ke akun Google yang dipakai login.
        </p>
      </div>

      <div className="flex items-center gap-4 pt-2">
        <Button variant="primary" className="px-6 py-3 text-sm font-medium rounded-full hover:bg-primary disabled:opacity-40" disabled={isSaving || isUploading || name.trim().length === 0} type="submit">
          {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
        {saved && <span className="text-xs text-primary">Tersimpan!</span>}
        {error && <span role="alert" className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
