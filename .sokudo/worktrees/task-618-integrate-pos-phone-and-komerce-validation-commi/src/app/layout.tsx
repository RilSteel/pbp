import type { Metadata } from "next";
import { headers } from "next/headers";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import { cn } from "@/lib/utils";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-dm",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Fragrance de la Vie — Katalog Parfum Indonesia",
    template: "%s | Fragrance de la Vie",
  },
  description:
    " katalog parfum terlengkap dengan ulasan jujur pecinta fragrance Indonesia. Dari top notes hingga dry down — temukan semua di sini.",
  keywords: [
    "parfum",
    "fragrance",
    "review parfum",
    "top notes",
    "base notes",
    "parfum indonesia",
    "fragrance de la vie",
  ],
  authors: [{ name: "Fragrance de la Vie" }],
  alternates: { canonical: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000" },
  openGraph: {
    title: "Fragrance de la Vie",
    description:
      "Katalog parfum terlengkap dengan ulasan jujur pecinta fragrance Indonesia.",
    type: "website",
    locale: "id_ID",
    siteName: "Fragrance de la Vie",
  },
  twitter: {
    card: "summary_large_image",
    title: "Fragrance de la Vie",
    description: "Katalog Parfum Indonesia",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: "/fhreiz_fragrance_icon_light.webp",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={cn(cormorant.variable, dmSans.variable, "font-sans")}
      data-scroll-behavior="smooth"
    >
      <body className="antialiased">
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  );
}
