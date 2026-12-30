"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X, ZoomIn } from "lucide-react";
import Button from "@/components/ui/Button";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";

type ParfumGalleryProps = {
  images: string[];
  emoji: string;
  name: string;
  bgGradient: string;
};

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export default function ParfumGallery({ images, emoji, name, bgGradient }: ParfumGalleryProps) {
  const list: string[] = images.filter(isSafeImageSrc);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const safeActive = Math.min(active, Math.max(list.length - 1, 0));
  const lightboxVisible = lightboxOpen && list.length > 0;

  useEffect(() => {
    if (!lightboxVisible) return;

    const previousOverflow = document.body.style.overflow;
    const trigger = triggerRef.current;

    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setLightboxOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      const focusOutside = activeElement === null || !dialog.contains(activeElement);

      if (event.shiftKey && (activeElement === first || focusOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (activeElement === last || focusOutside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [lightboxVisible, list.length]);

  useEffect(() => {
    if (!lightboxOpen || list.length > 0) return;
    const timeoutId = globalThis.setTimeout(() => setLightboxOpen(false), 0);
    return () => globalThis.clearTimeout(timeoutId);
  }, [lightboxOpen, list.length]);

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

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) setLightboxOpen(false);
  };

  const lightbox = lightboxVisible ? (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${name}`}
      tabIndex={-1}
      className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4 md:p-10"
      onClick={handleBackdropClick}
    >
      <Button
        ref={closeRef}
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => setLightboxOpen(false)}
        aria-label="Tutup perbesar"
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 shrink-0 rounded-full"
      >
        <X size={24} aria-hidden="true" />
      </Button>
      <Image
        src={cldUrl(list[safeActive], 1200)}
        alt={name}
        width={1200}
        height={1200}
        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      />
      {list.length > 1 && (
        <div
          role="group"
          aria-label={`Pilih foto ${name} di perbesar`}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 flex max-w-[calc(100vw-2rem)] gap-2 overflow-x-auto overscroll-x-contain pb-1"
        >
          {list.map((img, i) => (
            <Button
              key={img}
              type="button"
              variant="secondary"
              size="sm"
              onClick={(event) => {
                event.stopPropagation();
                setActive(i);
              }}
              aria-label={`Foto ${i + 1} dari ${list.length}`}
              aria-pressed={i === safeActive}
              className={`size-14 shrink-0 rounded-lg overflow-hidden p-0 motion-reduce:transition-none ${
                i === safeActive
                  ? "ring-2 ring-button-text"
                  : "opacity-70 hover:opacity-100 focus-visible:opacity-100"
              }`}
            >
              <Image src={cldUrl(img, 80)} alt="" width={56} height={56} className="w-full h-full object-cover" />
            </Button>
          ))}
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="max-w-sm mx-auto w-full">
      <Button
        ref={triggerRef}
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => setLightboxOpen(true)}
        aria-label={`Perbesar foto ${name}`}
        aria-haspopup="dialog"
        aria-expanded={lightboxOpen}
        className="relative w-full aspect-square min-h-0 rounded-2xl overflow-hidden border-none cursor-zoom-in bg-transparent p-0 group"
      >
        <Image src={src(list[safeActive])} alt={name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 overlay-sm text-[0.65rem] tracking-wide uppercase rounded-full px-3 py-1.5 backdrop-blur-sm opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 motion-reduce:transition-none">
          <ZoomIn size={12} aria-hidden="true" /> Perbesar
        </span>
      </Button>

      {list.length > 1 && (
        <div
          role="group"
          aria-label={`Pilih foto ${name}`}
          className="flex max-w-full gap-2 mt-3 overflow-x-auto overscroll-x-contain pb-1"
        >
          {list.map((img, i) => (
            <Button
              key={img}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setActive(i)}
              aria-label={`Lihat foto ${i + 1} dari ${list.length} ${name}`}
              aria-pressed={i === safeActive}
              className={`size-16 shrink-0 rounded-lg overflow-hidden p-0 transition-[opacity,box-shadow] motion-reduce:transition-none ${
                i === safeActive
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                  : "opacity-70 hover:opacity-100 focus-visible:opacity-100"
              }`}
            >
              <Image src={cldUrl(img, 120)} alt="" width={64} height={64} className="w-full h-full object-cover" />
            </Button>
          ))}
        </div>
      )}

      {lightbox && typeof document !== "undefined" ? createPortal(lightbox, document.body) : null}
    </div>
  );
}
