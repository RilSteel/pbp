"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { X, ZoomIn } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";

type ParfumGalleryProps = {
  images: string[];
  emoji: string;
  name: string;
  bgGradient: string;
};

export default function ParfumGallery({ images, emoji, name, bgGradient }: ParfumGalleryProps) {
  const list: string[] = images.filter(isSafeImageSrc);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [active, setActive] = useState(0);

  const safeActive = Math.min(active, Math.max(list.length - 1, 0));

  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [lightboxOpen]);

  if (list.length === 0) {
    return (
      <div
        className="rounded-2xl flex items-center justify-center aspect-square max-w-sm mx-auto w-full overflow-hidden"
        style={{ background: bgGradient }}
      >
        <span className="text-8xl opacity-60">{emoji}</span>
      </div>
    );
  }

  const src = (url: string) => cldUrl(url, 600);

  return (
    <div className="max-w-sm mx-auto w-full">
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        aria-label={`Perbesar foto ${name}`}
        className="relative w-full aspect-square rounded-2xl overflow-hidden border-none cursor-zoom-in bg-transparent p-0 group"
      >
        <Image src={src(list[safeActive])} alt={name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 overlay-sm text-[0.65rem] tracking-wide uppercase rounded-full px-3 py-1.5 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <ZoomIn size={12} /> Perbesar
        </span>
      </button>

      {list.length > 1 && (
        <div className="flex gap-2 mt-3">
          {list.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Lihat foto ${i + 1} dari ${list.length} ${name}`}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer bg-transparent p-0 ${
                i === safeActive ? "border-primary" : "border-border hover:border-primary"
              }`}
            >
              <Image src={cldUrl(img, 120)} alt="" width={64} height={64} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

       {lightboxOpen && (
         <div
           role="dialog"
           aria-modal="true"
           aria-label={`Foto ${name}`}
           className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 md:p-10"
           onClick={() => setLightboxOpen(false)}
         >
           <button
             type="button"
             onClick={() => setLightboxOpen(false)}
             aria-label="Tutup perbesar"
             className="absolute top-4 right-4 text-white/80 hover:text-white bg-transparent border-none cursor-pointer"
           >
            <X size={28} />
          </button>
          <Image
            src={cldUrl(list[safeActive], 1200)}
            alt={name}
            width={1200}
            height={1200}
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          {list.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
              {list.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActive(i);
                  }}
                  aria-label={`Foto ${i + 1} dari ${list.length}`}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 cursor-pointer bg-transparent p-0 ${
                    i === safeActive ? "border-white" : "border-white/30"
                  }`}
                >
                  <Image src={cldUrl(img, 80)} alt="" width={56} height={56} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}