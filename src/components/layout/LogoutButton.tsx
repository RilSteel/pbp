"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { signOut } from "next-auth/react";
import Button from "@/components/ui/Button";

type Props = {
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  title?: string;
};

export default function LogoutButton({ className, children, ...rest }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function confirm() {
    setPending(true);
    signOut({ callbackUrl: "/" });
  }

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled])");
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pending]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={className}
        {...rest}
      >
        {children}
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-50 overflow-y-auto overlay-md"
          onClick={() => !pending && close()}
        >
        <div className="flex min-h-full items-center justify-center p-4">
          <div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            aria-describedby="logout-dialog-message"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-border bg-background px-6 pt-8 pb-6 text-center shadow-xl"
          >
            <h2
              id="logout-dialog-title"
              className="font-cormorant text-2xl font-light text-heading leading-tight"
            >
              Keluar dari akun?
            </h2>
            <p
              id="logout-dialog-message"
              className="mt-3 text-sm leading-relaxed text-text-muted"
            >
              Kamu perlu masuk lagi untuk menulis review, vote, dan lihat koleksi favorit.
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <Button
                variant="primary"
                className="min-h-11 w-full focus:ring-0 focus:ring-offset-0"
                onClick={confirm}
                disabled={pending}
                aria-busy={pending}
              >
                {pending ? "Sedang keluar..." : "Ya, Keluar"}
              </Button>
              <Button
                ref={cancelRef}
                variant="secondary"
                className="min-h-11 w-full bg-transparent border-border text-heading hover:bg-surface focus:ring-0 focus:ring-offset-0"
                onClick={close}
                disabled={pending}
              >
                Batal
              </Button>
            </div>
          </div>
        </div>
        </div>,
        document.body,
      )}
    </>
  );
}