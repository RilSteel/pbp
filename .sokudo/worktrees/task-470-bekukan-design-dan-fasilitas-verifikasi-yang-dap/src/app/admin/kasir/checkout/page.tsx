"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import CheckoutForm from "@/components/cashier/CheckoutForm";

export default function KasirCheckoutPage() {
  const router = useRouter();
  const { status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/api/auth/signin?callbackUrl=/admin/kasir/checkout");
    }
  }, [status, router]);

  if (status === "loading") {
    return <div className="py-16 text-center text-text-muted">Memuat kasir…</div>;
  }
  if (status === "unauthenticated") {
    return null;
  }

  return (
    <div className="py-6">
      <h1 className="font-cormorant text-2xl text-heading mb-6">Checkout Kasir</h1>
      <CheckoutForm />
    </div>
  );
}
