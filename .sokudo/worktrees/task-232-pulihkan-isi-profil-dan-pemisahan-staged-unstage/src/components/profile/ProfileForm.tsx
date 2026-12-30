"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CldUploadWidget } from "next-cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import Button from "@/components/ui/Button";

type Props = {
  initialName: string;
  initialImage: string | null;
  email: string | null;
};

export default function ProfileForm({ initialName, initialImage, email }: Props) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const [name, setName] = useState(initialName);
  const [image, setImage] = useState(initialImage);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), image }),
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
          <CldUploadWidget
            signatureEndpoint="/api/sign-cloudinary-params"
            options={{ maxFiles: 1, sources: ["local", "camera"], croppingAspectRatio: 1 }}
            onSuccess={(result) => {
              const info = result?.info;
              if (info && typeof info === "object" && "secure_url" in info) {
                setImage(info.secure_url as string);
              }
            }}
          >
            {() => (
                <Button variant="secondary" className="px-4 py-2 text-sm font-medium rounded-full hover:border-primary hover:text-primary">
                  Ganti Foto
                </Button>
            )}
          </CldUploadWidget>
        </div>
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
        <Button variant="primary" className="px-6 py-3 text-sm font-medium rounded-full hover:bg-primary disabled:opacity-40" disabled={isSaving || name.trim().length === 0} type="submit">
          {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
        {saved && <span className="text-xs text-primary">Tersimpan!</span>}
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
