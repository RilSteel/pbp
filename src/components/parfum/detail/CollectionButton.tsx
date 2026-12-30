"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";

type Props = {
  parfumId: string;
};

export default function CollectionButton({ parfumId }: Props) {
  const { status } = useSession();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const isLoggedIn = status === "authenticated";
  const sessionLoading = status === "loading";

  const [inCollection, setInCollection] = useState(false);
  const [fetchDone, setFetchDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch(`/api/collections?parfumId=${parfumId}`)
      .then((res) => res.json())
      .then((data) => {
        if (mountedRef.current) {
          setInCollection(data.inCollection);
          setFetchDone(true);
        }
      })
      .catch(() => { if (mountedRef.current) setFetchDone(true); });
  }, [status, parfumId]);

  async function handleToggle() {
    if (!isLoggedIn) {
      const query = searchParams.toString();
      const callbackUrl = `${pathname}${query ? `?${query}` : ""}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parfumId }),
      });
      const data = await res.json();
      if (res.ok) {
        setInCollection(data.added);
      }
    } catch {
      toast.error("Gagal menyimpan ke koleksi. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  if (sessionLoading || (isLoggedIn && !fetchDone)) {
    return (
      <Button variant="primary" disabled isLoading>
        <Heart size={16} className="inline mr-1.5 -mt-0.5" />
        Memuat...
      </Button>
    );
  }

  if (inCollection) {
    return (
      <Button
        variant="primary"
        onClick={handleToggle}
        disabled={saving}
      >
        <Heart size={16} className="inline mr-1.5 -mt-0.5 fill-current" />
        {saving ? "Menyimpan..." : "Tersimpan"}
      </Button>
    );
  }

  return (
    <Button
      variant="primary"
      onClick={handleToggle}
      disabled={saving}
    >
      <Heart size={16} className="inline mr-1.5 -mt-0.5" />
      {saving ? "Menyimpan..." : "+ Tambah ke Koleksi"}
    </Button>
  );
}
