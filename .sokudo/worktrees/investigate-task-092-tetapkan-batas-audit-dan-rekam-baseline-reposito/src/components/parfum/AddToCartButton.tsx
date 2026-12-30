"use client";

import { useState, useRef, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import Button from "@/components/ui/Button";

type Props = {
  parfumId: string;
  outOfStock?: boolean;
};

export default function AddToCartButton({ parfumId, outOfStock = false }: Props) {
  const { status } = useSession();
  const isLoggedIn = status === "authenticated";
  const { addItem } = useCart();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleAdd() {
    if (!isLoggedIn) {
      toast("Silakan login terlebih dahulu", {
        description: "Kamu perlu masuk akun untuk menambahkan ke keranjang.",
        action: {
          label: "Masuk",
          onClick: () => signIn("google"),
        },
      });
      return;
    }

    setSaving(true);
    try {
      const ok = await addItem(parfumId, 1);
      if (ok) {
        setFeedback(true);
        timerRef.current = setTimeout(() => setFeedback(false), 2000);
      }
    } catch {
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button variant="primary" className="px-10 py-4 text-sm font-medium rounded-full hover:bg-primary disabled:opacity-50 inline-flex items-center gap-2" disabled={saving || outOfStock} onClick={handleAdd}>
      <ShoppingCart size={16} />
      {outOfStock ? "Stok Habis" : saving ? "Menambahkan..." : feedback ? "Ditambahkan!" : "+ Keranjang"}
    </Button>
  );
}
