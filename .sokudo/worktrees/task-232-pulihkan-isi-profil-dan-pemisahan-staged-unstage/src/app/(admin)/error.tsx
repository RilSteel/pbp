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
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-8 text-center">
      <div className="text-6xl mb-6">⚠️</div>
      <h2 className="font-cormorant text-4xl font-light text-heading mb-4">
        Terjadi Kesalahan
      </h2>
      <p className="text-sm text-text-muted max-w-sm leading-relaxed mb-10">
        Something went wrong in the admin panel. Try again or return to dashboard.
      </p>
      <div className="flex gap-4">
        <Button variant="primary" className="px-8 py-3.5 text-sm font-medium rounded-full" onClick={reset}>
          Try Again
        </Button>
        <Link
          href="/admin"
          className="border border-border text-text-main px-8 py-3.5 text-sm font-medium rounded-full no-underline hover:border-primary hover:text-primary transition-colors duration-200"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
