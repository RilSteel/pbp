"use client";

import { Toaster as SonnerToaster } from "sonner";

export default function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      mobileOffset={{ bottom: "var(--bottom-chrome-offset)" }}
      toastOptions={{
        style: {
          background: "#276678",
          color: "#FFFFFF",
          border: "1px solid rgba(39, 102, 120, 0.12)",
          fontSize: "0.875rem",
          fontFamily: '"DM Sans", sans-serif',
        },
        className: "rounded-xl shadow-lg",
      }}
      closeButton
      richColors={false}
    />
  );
}
