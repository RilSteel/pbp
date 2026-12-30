"use client";

import { useEffect, useRef } from "react";
import Button from "@/components/ui/Button";

type RoleChangeDialogProps = {
  open: boolean;
  targetName: string;
  targetEmail: string;
  currentRole: string;
  nextRole: string;
  isLoading: boolean;
  error: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

const roleLabel = (role: string) => ({ user: "Pengguna", admin: "Admin", owner: "Pemilik" })[role] ?? role;

export default function RoleChangeDialog({
  open,
  targetName,
  targetEmail,
  currentRole,
  nextRole,
  isLoading,
  error,
  onConfirm,
  onCancel,
}: RoleChangeDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      triggerRef.current?.focus();
      return;
    }

    triggerRef.current = document.activeElement as HTMLElement;
    cancelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) {
        onCancel();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], select, input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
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
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoading, onCancel, open]);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-dialog-title"
      aria-describedby="role-dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overlay-md"
      onClick={() => { if (!isLoading) onCancel(); }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-[var(--shadow-soft)]"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="role-dialog-title" className="font-cormorant text-2xl text-heading">
          Konfirmasi perubahan role
        </h2>
        <p id="role-dialog-description" className="mt-3 text-sm leading-relaxed text-text-muted">
          Ubah role {targetName} ({targetEmail}) dari {roleLabel(currentRole)} menjadi {roleLabel(nextRole)}?
        </p>
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button ref={cancelRef} variant="secondary" disabled={isLoading} onClick={onCancel}>
            Batal
          </Button>
          <Button variant="primary" isLoading={isLoading} onClick={onConfirm}>
            Simpan perubahan
          </Button>
        </div>
      </div>
    </div>
  );
}
