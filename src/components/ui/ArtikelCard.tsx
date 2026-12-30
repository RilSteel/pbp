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
  split?: boolean;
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
  split = false,
  imageUrl,
}: ArtikelCardProps) {
  return (
    <Link
      href={`/artikel/${slug}`}
      className={`group block min-w-0 max-w-full cursor-pointer no-underline transition-transform duration-300 hover:-translate-y-1 ${
        split ? "lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center lg:gap-10" : ""
      }`}
    >
      <div
        className={`w-full rounded-xl overflow-hidden mb-5 relative ${
          large ? "aspect-[16/10]" : "aspect-video"
        } ${
          split ? "lg:mb-0 lg:aspect-auto lg:h-[360px] xl:h-[400px]" : ""
        }`}
      >
        {isSafeImageSrc(imageUrl) ? (
          <Image src={cldUrl(imageUrl, large ? 1200 : 700)} alt={title} fill sizes={split ? "(max-width: 1024px) 100vw, 60vw" : "(max-width: 768px) 100vw, 50vw"} className="object-cover" />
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

      <div className="min-w-0">
        <div className="min-w-0 text-[0.65rem] tracking-[0.15em] uppercase text-primary mb-2 [overflow-wrap:anywhere]">
          {tag}
        </div>
        <h3
          className={`min-w-0 font-cormorant font-semibold text-heading leading-snug mb-2 group-hover:text-primary transition-colors duration-200 [overflow-wrap:anywhere] ${
            large ? (split ? "text-2xl lg:text-4xl" : "text-2xl") : "text-lg"
          }`}
        >
          {title}
        </h3>

        {large && excerpt && (
          <p className="min-w-0 text-sm leading-relaxed text-text-muted mb-4 [overflow-wrap:anywhere]">{excerpt}</p>
        )}

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-text-muted">
          <span className="min-w-0 max-w-full [overflow-wrap:anywhere]">{readTime}</span>
          <span className="inline-flex min-w-0 max-w-full items-center gap-2">
            <span className="w-1 h-1 shrink-0 rounded-full bg-text-muted" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{formatIndonesianDate(date)}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
