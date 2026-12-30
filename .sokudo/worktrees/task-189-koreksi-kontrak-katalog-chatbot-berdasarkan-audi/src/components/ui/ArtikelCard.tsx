import Link from "next/link";
import Image from "next/image";
import { formatIndonesianDate, isSafeImageSrc } from "@/lib/format";
import { cldUrl } from "@/lib/cloudinary";

type ArtikelCardProps = {
  title: string;
  tag: string;
  readTime: string;
  date: string;
  emoji: string;
  bgGradient: string;
  slug: string;
  excerpt?: string;
  large?: boolean;
  imageUrl?: string | null;
};

export default function ArtikelCard({
  title,
  tag,
  readTime,
  date,
  emoji,
  bgGradient,
  slug,
  excerpt,
  large = false,
  imageUrl,
}: ArtikelCardProps) {
  return (
    <Link
      href={`/artikel/${slug}`}
      className="group block cursor-pointer no-underline transition-transform duration-300 hover:-translate-y-1"
    >
      <div
        className={`w-full rounded-xl overflow-hidden mb-5 relative ${
          large ? "aspect-[16/10]" : "aspect-video"
        }`}
      >
        {isSafeImageSrc(imageUrl) ? (
          <Image src={cldUrl(imageUrl, large ? 1200 : 700)} alt={title} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-4xl"
            style={{ background: bgGradient }}
          >
            {emoji}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-heading/40 to-transparent" />
      </div>

      <div className="text-[0.65rem] tracking-[0.15em] uppercase text-primary mb-2">
        {tag}
      </div>
      <h3
        className={`font-cormorant font-semibold text-heading leading-snug mb-2 group-hover:text-primary transition-colors duration-200 ${
          large ? "text-2xl" : "text-lg"
        }`}
      >
        {title}
      </h3>

      {large && excerpt && (
        <p className="text-sm leading-relaxed text-text-muted mb-4">{excerpt}</p>
      )}

      <div className="flex items-center gap-2 text-[0.72rem] text-text-muted">
        <span>{readTime}</span>
        <span className="w-1 h-1 rounded-full bg-text-muted" />
        <span>{formatIndonesianDate(date)}</span>
      </div>
    </Link>
  );
}
