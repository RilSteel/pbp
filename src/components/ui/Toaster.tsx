"use client";

import { Toaster as SonnerToaster } from "sonner";

export default function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      mobileOffset={{ bottom: "var(--bottom-chrome-offset)" }}
      toastOptions={{
        style: {
          background: "var(--color-surface)",
          color: "var(--color-text-main)",
          border: "1px solid var(--color-border)",
          fontSize: "0.875rem",
          fontFamily: "var(--font-dm)",
        },
        className: "rounded-xl shadow-card",
      }}
      closeButton
      richColors={false}
    />
  );
}