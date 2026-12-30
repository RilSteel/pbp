import Link from "next/link";
import { ShieldCheck, QrCode, PackageCheck, BadgeCheck } from "lucide-react";

const TRUST_POINTS = [
  {
    icon: BadgeCheck,
    title: "100% Produk Asli",
    desc: "Dari distributor resmi, tanpa barang KW/reject.",
  },
  {
    icon: QrCode,
    title: "Batch Code Bisa Dicek",
    desc: "Setiap box punya batch code yang bisa diverifikasi.",
  },
  {
    icon: PackageCheck,
    title: "Kemasan Terverifikasi",
    desc: "Cetakan box, segel, dan kemasan dicek sebelum kirim.",
  },
];

type TrustBlockProps = {
  articleSlug?: string;
};

export default function TrustBlock({ articleSlug = "panduan-beli-parfum-online-aman" }: TrustBlockProps) {
  return (
    <div className="bg-background border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck size={16} className="text-primary" />
        <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary font-medium">
          Kenapa Belanja di Sini Aman
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {TRUST_POINTS.map((point) => (
          <div key={point.title} className="flex items-start gap-3">
            <point.icon size={16} className="text-text-muted shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-medium text-heading">{point.title}</div>
              <div className="text-xs text-text-muted leading-relaxed">{point.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <Link
        href={`/artikel/${articleSlug}`}
        className="inline-block text-xs text-primary no-underline hover:underline mt-4"
      >
        Cara cek keaslian selengkapnya
      </Link>
    </div>
  );
}