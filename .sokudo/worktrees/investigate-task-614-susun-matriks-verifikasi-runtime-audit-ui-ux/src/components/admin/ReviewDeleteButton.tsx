"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Button from "@/components/ui/Button";

type Props = {
  endpoint: string;
  itemName: string;
};

type DeleteActionOptions = {
  fetchImpl?: typeof fetch;
  onSuccess?: () => void;
  onError?: (message: string) => void;
};

export async function executeReviewDelete(
  endpoint: string,
  { fetchImpl = fetch, onSuccess, onError }: DeleteActionOptions = {},
): Promise<boolean> {
  try {
    const response = await fetchImpl(endpoint, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => null) as { error?: unknown } | null;
      throw new Error(typeof data?.error === "string" ? data.error : "Gagal hapus.");
    }
  } catch (error) {
    onError?.(error instanceof Error ? error.message : "Gagal hapus.");
    return false;
  }

  onSuccess?.();
  return true;
}

export default function ReviewDeleteButton({ endpoint, itemName }: Props) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    await executeReviewDelete(endpoint, {
      onSuccess: () => {
        toast.success(`${itemName} berhasil dihapus.`);
        router.refresh();
      },
      onError: (message) => {
        setError(message);
        toast.error(message);
        setIsDeleting(false);
      },
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setConfirmOpen(true)}
        disabled={isDeleting}
        title="Hapus"
        aria-label={`Hapus ${itemName}`}
        className="w-11 h-11 !p-0 flex items-center justify-center rounded-lg text-danger hover:bg-danger/10 transition-colors bg-transparent border-none"
      >
        <Trash2 size={16} />
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        title="Yakin mau hapus?"
        message={`"${itemName}" bakal dihapus permanen dan rating parfum akan dihitung ulang.`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          handleDelete();
        }}
      />
      {error && <div className="text-xs text-danger mt-2">{error}</div>}
    </>
  );
}
