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
  price?: number | null;
  emoji: string;
  bgGradient: string;
  slug: string;
  large?: boolean;
  imageUrl?: string | null;
};

function formatPrice(price: number): string {
  return `Rp ${price.toLocaleString("id-ID")}`;
}

type ParfumCardSkeletonProps = {
  large?: boolean;
};

const imageAreaClass = (large: boolean) =>
  `w-full flex items-center justify-center relative overflow-hidden ${large ? "aspect-[2/1]" : "aspect-square"}`;

export function ParfumCardSkeleton({ large = false }: ParfumCardSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-2xl border border-border bg-background animate-pulse motion-reduce:animate-none ${large ? "col-span-2" : ""}`}
    >
      <div className={`${imageAreaClass(large)} bg-surface`} />
      <div className="min-w-0 p-3 sm:p-5">
        <div className="mb-2 hidden h-2 w-2/3 rounded bg-border md:block" />
        <div className="mb-2 h-5 w-full rounded bg-border" />
        <div className="mb-4 h-3 w-1/2 rounded bg-border" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="h-3 w-12 rounded bg-border" />
          <div className="h-4 w-16 rounded bg-border" />
        </div>
      </div>
    </div>
  );
}

export default function ParfumCard({
  name,
  brand,
  accord,
  rating,
  price,
  emoji,
  bgGradient,
  slug,
  large = false,
  imageUrl,
}: ParfumCardProps) {
  const safeImageUrl = isSafeImageSrc(imageUrl) ? imageUrl : null;

  return (
    <Link
      href={`/parfum/${slug}`}
      aria-label={`Lihat parfum ${name} dari ${brand}`}
      className={`
        group block bg-background border border-border rounded-2xl overflow-hidden
        cursor-pointer transition-all duration-300 no-underline focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background
        [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1.5
        [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--shadow-card)]
        motion-reduce:transform-none motion-reduce:transition-none motion-reduce:hover:transform-none
        ${large ? "col-span-2" : ""}
      `}
    >
      <div
        className={imageAreaClass(large)}
        style={safeImageUrl ? undefined : { background: bgGradient }}
      >
        {safeImageUrl ? (
          <Image
            src={cldUrl(safeImageUrl, 600)}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true" className="text-5xl opacity-60 relative z-10">{emoji}</span>
        )}
      </div>

      <div className="min-w-0 p-3 sm:p-5">
        <div className={`mb-1 hidden break-words text-[0.65rem] uppercase leading-tight tracking-[0.15em] md:block ${getAccordAccentClass(accord)}`}>
          {accord}
        </div>
        <div className="mb-0.5 break-words font-cormorant text-base font-semibold leading-tight text-heading sm:text-lg">
          {name}
        </div>
        <div className="mb-3 break-words text-xs leading-snug text-text-muted">{brand}</div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            aria-label={rating > 0 ? `Rating ${rating} dari 5` : "Parfum baru"}
            className="flex shrink-0 items-center gap-1 text-xs font-medium text-warning"
          >
            {rating > 0 ? <><span aria-hidden="true">★</span> {rating}</> : "Baru"}
          </span>
          {price != null && (
            <span className="max-w-full break-words text-right text-sm font-semibold leading-tight text-heading">
              {formatPrice(price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
