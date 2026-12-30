"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";

type Item = { id: string; label: string };

type Props = {
  items: Item[];
  activeId: string;
  onSelect: (id: string) => void;
  label?: string;
  fadeFrom?: string;
  speed?: number;
};

const RESUME_DELAY_MS = 2000;

export default function NotesCarousel({
  items,
  activeId,
  onSelect,
  label = "Daftar note",
  fadeFrom = "from-background",
  speed = 40,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const posRef = useRef(0);
  const resumeTimer = useRef<number | undefined>(undefined);
  const [sets, setSets] = useState(2);
  const [ready, setReady] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const measure = useCallback(() => {
    const el = trackRef.current;
    const group = groupRef.current;
    if (!el || !group) return;
    const groupW = group.offsetWidth;
    if (groupW > 0) {
      setSets(Math.max(2, Math.ceil(el.clientWidth / groupW) + 1));
      setReady(true);
    }
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(measure);
    const el = trackRef.current;
    el?.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(id);
      el?.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure, items.length]);

  useEffect(() => {
    if (!ready) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const el = trackRef.current;
      const group = groupRef.current;
      if (el && group) {
        const dt = Math.min((now - last) / 1000, 0.1);
        if (pausedRef.current) {
          posRef.current = el.scrollLeft;
        } else {
          posRef.current += speed * dt;
          if (posRef.current >= group.offsetWidth) posRef.current -= group.offsetWidth;
          el.scrollLeft = posRef.current;
        }
      }
      last = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ready, speed]);

  function pause() {
    pausedRef.current = true;
    window.clearTimeout(resumeTimer.current);
  }
  function resume() {
    pausedRef.current = false;
  }
  function resumeLater() {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(resume, RESUME_DELAY_MS);
  }


  const renderChip = (item: Item) => {
    const active = item.id === activeId;
    return (
      <Button
        key={item.id}
        type="button"
        variant={active ? "primary" : "secondary"}
        size="sm"
        aria-pressed={active}
        onClick={() => onSelect(item.id)}
        className="min-h-11 shrink-0 whitespace-nowrap px-5 py-2.5"
      >
        {item.label}
      </Button>
    );
  };

  return (
    <div
      role="region"
      aria-label={label}
      className="relative"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) resumeLater();
      }}
      onTouchStart={pause}
      onTouchEnd={resumeLater}
    >
      <div ref={trackRef} className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max">
          {Array.from({ length: sets }, (_, si) => (
            <div
              key={si}
              ref={si === 0 ? groupRef : undefined}
              aria-hidden={si > 0 ? true : undefined}
              inert={si > 0}
              className="flex w-max gap-3 pr-3"
            >
              {items.map(renderChip)}
            </div>
          ))}
        </div>
      </div>

      {canNext && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l ${fadeFrom} to-transparent md:hidden`}
        />
      )}
    </div>
  );
}