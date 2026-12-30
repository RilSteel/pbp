"use client";

import { useEffect, useState } from "react";
import AddToCartButton from "@/components/parfum/AddToCartButton";

type Props = {
  parfumId: string;
  name: string;
  price: number | null;
  outOfStock: boolean;
};

export default function MobileBuyBar({ parfumId, name, price, outOfStock }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById("pdp-hero-cta");
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(
        !entry.isIntersecting
        && entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0)
      ),
      { rootMargin: "0px 0px -15% 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-testid="mobile-buy-bar"
      inert={!visible}
      className={`md:hidden fixed bottom-[var(--bottom-chrome-offset)] left-0 right-0 z-40 px-4 pt-3 pb-3 bg-background/95 backdrop-blur border-t border-border transition-transform duration-300 ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="shrink-0 min-w-0">
          <p className="text-[0.7rem] tracking-[0.12em] uppercase text-text-muted truncate">{name}</p>
          <p className="text-lg font-cormorant font-semibold text-heading leading-tight truncate">
            {price ? `Rp ${price.toLocaleString("id-ID")}` : "Harga belum ditentukan"}
          </p>
        </div>
        <div className="flex-1 flex justify-end">
          <AddToCartButton parfumId={parfumId} outOfStock={outOfStock} />
        </div>
      </div>
    </div>
  );
}
