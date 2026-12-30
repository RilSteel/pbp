"use client";

import { useState, useRef, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { Plus, ShoppingCart } from "lucide-react";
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

  const addLabel = outOfStock ? "Stok Habis" : saving ? "Menambahkan..." : feedback ? "Ditambahkan!" : "+ Keranjang";
  const compact = !outOfStock && !saving && !feedback;

  return (
    <Button
      variant="primary"
      aria-label={addLabel}
      className={`rounded-full hover:bg-primary disabled:opacity-50 inline-flex items-center justify-center gap-2 text-sm font-medium ${compact ? "h-11 px-3 md:h-auto md:w-auto md:px-10 md:py-4" : "px-10 py-4"}`}
      disabled={saving || outOfStock}
      onClick={handleAdd}
    >
      {compact ? (
        <>
          <ShoppingCart size={18} className="md:hidden" aria-hidden="true" /><Plus size={14} className="-ml-1 md:hidden" aria-hidden="true" />
          <span className="hidden md:inline-flex items-center gap-2"><ShoppingCart size={16} aria-hidden="true" />+ Keranjang</span>
        </>
      ) : (
        <>
          <ShoppingCart size={16} aria-hidden="true" />
          {addLabel}
        </>
      )}
    </Button>
  );
}
