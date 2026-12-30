import Link from "next/link";
import { LogoFull } from "@/components/ui/Logo";

const footerLinks: Record<string, { label: string; href: string }[]> = {
  Jelajahi: [
    { label: "Katalog Parfum", href: "/parfum" },
    { label: "Directory Brand", href: "/brand" },
    { label: "Cari by Notes", href: "/notes" },
    { label: "Parfum Terpopuler", href: "/parfum?sort=rating" },
  ],
  Konten: [
    { label: "Artikel & Review", href: "/artikel" },
    { label: "Panduan Pemula", href: "/artikel" },
    { label: "Edukasi Parfum", href: "/artikel" },
  ],
  Kebijakan: [
    { label: "Kebijakan Retur", href: "/kebijakan/retur" },
    { label: "Garansi Keaslian", href: "/kebijakan/garansi-keaslian" },
    { label: "Syarat & Ketentuan", href: "/kebijakan/syarat-ketentuan" },
    { label: "Privasi", href: "/kebijakan/privasi" },
  ],
  Lainnya: [
    { label: "Kontak", href: "/kontak" },
    { label: "Fragrance de la Vie Store", href: "/" },
  ],
};

export default function Footer() {
  return (
    <>
      <footer className="bg-surface border-t border-border px-8 md:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div>
          <Link
            href="/"
            className="no-underline block mb-4 w-fit"
          >
            <LogoFull className="h-9 w-auto object-contain" />
          </Link>
          <p className="text-sm leading-relaxed text-text-muted max-w-[260px]">
            Katalog parfum Indonesia. Temukan, pelajari, dan bagikan
            pengalaman aromamu.
          </p>
        </div>

        {Object.entries(footerLinks).map(([title, links]) => (
          <div key={title}>
            <div className="text-[0.72rem] tracking-[0.15em] uppercase text-heading font-medium mb-5">
              {title}
            </div>
            <ul className="flex flex-col gap-3 list-none">
              {links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-text-muted no-underline hover:text-primary transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </footer>

      <div className="bg-surface border-t border-border px-8 md:px-12 py-5 flex flex-col md:flex-row justify-between items-center gap-2 text-xs text-text-muted">
        <span>© 2026 Fragrance de la Vie. Semua hak dilindungi.</span>
        <span>Made for Fragrance Enthusiasts</span>
      </div>
    </>
  );
}
