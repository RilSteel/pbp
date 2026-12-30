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
    { label: "Akun Saya", href: "/profile" },
    { label: "Fragrance de la Vie Store", href: "/" },
  ],
};

export default function Footer() {
  return (
    <>
      <footer className="bg-surface border-t border-border px-8 md:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="min-w-0">
          <Link
            href="/"
            className="mb-4 flex min-h-11 min-w-11 w-fit max-w-full items-center no-underline"
          >
            <LogoFull className="h-9 w-auto object-contain" />
          </Link>
          <p className="max-w-[260px] min-w-0 break-words text-sm leading-relaxed text-text-muted">
            Katalog parfum Indonesia. Temukan, pelajari, dan bagikan
            pengalaman aromamu.
          </p>
        </div>

        {Object.entries(footerLinks).map(([title, links]) => (
          <div key={title} className="min-w-0">
            <div className="text-[0.72rem] tracking-[0.15em] uppercase text-heading font-medium mb-5">
              {title}
            </div>
            <ul className="flex min-w-0 list-none flex-col gap-3">
              {links.map((link) => (
                <li key={link.label} className="min-w-0">
                  <Link
                    href={link.href}
                    className="flex min-h-11 min-w-11 w-fit max-w-full items-center break-words py-2 text-sm text-text-muted no-underline transition-colors duration-200 hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </footer>

      <div className="flex min-w-0 flex-col flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-8 py-5 text-center text-xs text-text-muted md:flex-row md:px-12 md:text-left">
        <span className="min-w-0 max-w-full break-words">
          © 2026 Fragrance de la Vie. Semua hak dilindungi.
        </span>
        <span className="min-w-0 max-w-full break-words md:text-right">
          Made for Fragrance Enthusiasts
        </span>
      </div>
    </>
  );
}
