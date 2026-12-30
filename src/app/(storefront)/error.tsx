"use client";

import { useEffect } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-8 text-center">
      <div className="text-6xl mb-6">🫧</div>
      <h2 className="font-cormorant text-4xl font-light text-heading mb-4">
        Terjadi Kesalahan
      </h2>
      <p className="text-sm text-text-muted max-w-sm leading-relaxed mb-10">
        Seperti parfum yang tumpah — ada yang tidak berjalan semestinya.
        Coba lagi atau kembali ke beranda.
      </p>
      <div className="flex gap-4">
        <Button variant="primary" className="px-8 py-3.5 text-sm font-medium rounded-full hover:bg-primary" onClick={reset}>
          Coba Lagi
        </Button>
        <Link
          href="/"
          className="border border-border text-text-main px-8 py-3.5 text-sm font-medium rounded-full no-underline hover:border-primary hover:text-primary transition-colors duration-200"
        >
          Beranda
        </Link>
      </div>
    </div>
  );
}
