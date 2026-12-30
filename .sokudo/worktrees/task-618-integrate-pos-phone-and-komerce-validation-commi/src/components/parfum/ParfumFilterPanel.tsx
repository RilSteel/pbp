"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Button from "@/components/ui/Button";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled]):not([tabindex='-1'])",
  "select:not([disabled])",
  "input:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

type ParfumFilterPanelProps = {
  children: ReactNode;
};

export default function ParfumFilterPanel({ children }: ParfumFilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    const desktopMediaQuery = window.matchMedia("(min-width: 768px)");

    const closePanel = () => setIsOpen(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePanel();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [],
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const handleBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) closePanel();
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    desktopMediaQuery.addEventListener("change", handleBreakpointChange);
    const focusFrame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      desktopMediaQuery.removeEventListener("change", handleBreakpointChange);
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [isOpen]);

  const closePanel = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <Button
        ref={triggerRef}
        type="button"
        variant="secondary"
        aria-controls="parfum-filter-panel"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="min-h-11 w-full"
      >
        Filter &amp; Urutkan
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <Button
            type="button"
            variant="secondary"
            tabIndex={-1}
            aria-label="Tutup panel Filter & Urutkan"
            onClick={closePanel}
            className="fixed inset-0 h-auto min-h-0 w-auto min-w-0 rounded-none border-none bg-heading/40 p-0 hover:bg-heading/40 active:bg-heading/40"
          >
            <span className="sr-only">Tutup panel Filter &amp; Urutkan</span>
          </Button>

          <section
            ref={dialogRef}
            id="parfum-filter-panel"
            role="dialog"
            aria-modal={true}
            aria-labelledby="parfum-filter-panel-title"
            className="absolute inset-x-0 bottom-0 max-h-[calc(100dvh-0.75rem)] overflow-x-hidden overflow-y-auto rounded-t-2xl bg-background shadow-[var(--shadow-medium)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-background px-4 py-3">
              <h2 id="parfum-filter-panel-title" className="text-lg font-semibold text-heading">
                Filter &amp; Urutkan
              </h2>
              <Button
                ref={closeButtonRef}
                type="button"
                variant="secondary"
                size="sm"
                onClick={closePanel}
                aria-label="Tutup panel Filter & Urutkan"
              >
                Tutup
              </Button>
            </div>

            <div className="px-4 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
              {children}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
