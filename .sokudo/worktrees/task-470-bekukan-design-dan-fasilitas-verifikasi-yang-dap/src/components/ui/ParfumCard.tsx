import Link from "next/link";
import Image from "next/image";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import { getAccordAccentClass } from "@/lib/accord-accent";

type ParfumCardProps = {
  name: string;
  brand: string;
  accord: string;
  rating: number;
  longevity: string | null;
  emoji: string;
  bgGradient: string;
  slug: string;
  large?: boolean;
  imageUrl?: string | null;
};

export default function ParfumCard({
  name,
  brand,
  accord,
  rating,
  longevity,
  emoji,
  bgGradient,
  slug,
  large = false,
  imageUrl,
}: ParfumCardProps) {
  return (
    <Link
      href={`/parfum/${slug}`}
      className={`
        group block bg-background border border-border rounded-2xl overflow-hidden
        cursor-pointer transition-all duration-300 no-underline
        hover:-translate-y-1.5 hover:shadow-[var(--shadow-card)]
        ${large ? "col-span-2" : ""}
      `}
    >
      <div
        className={`w-full flex items-center justify-center relative overflow-hidden
          ${large ? "aspect-[2/1]" : "aspect-square"}
        `}
        style={imageUrl ? undefined : { background: bgGradient }}
      >
        {isSafeImageSrc(imageUrl) ? (
          <Image
            src={cldUrl(imageUrl, 600)}
            alt={name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <span className="text-5xl opacity-60 relative z-10">{emoji}</span>
        )}
      </div>

      <div className="p-5">
        <div className={`text-[0.65rem] tracking-[0.15em] uppercase mb-1 ${getAccordAccentClass(accord)}`}>
          {accord}
        </div>
        <div className="font-cormorant text-lg font-semibold text-heading mb-0.5">
          {name}
        </div>
        <div className="text-xs text-text-muted mb-3">{brand}</div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1 text-xs font-medium text-warning">
            {rating > 0 ? `★ ${rating}` : "Baru"}
          </span>
          {longevity && (
            <span className="text-[0.7rem] text-text-muted bg-surface px-3 py-0.5 rounded-full">
              {longevity}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
