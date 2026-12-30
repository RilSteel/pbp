"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import Toaster from "@/components/ui/Toaster";
import { CartProvider } from "@/context/CartContext";

export default function Providers({
  children,
  nonce,
}: {
  children: React.ReactNode;
  nonce?: string;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      <SessionProvider>
        <CartProvider>
          {children}
          <Toaster />
        </CartProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
