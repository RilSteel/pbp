"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type DeleteItemType = "parfum" | "brand" | "note" | "accord" | "artikel";

type Props = {
  endpoint: string;
  itemName: string;
  itemType: DeleteItemType;
};

function getConfirmationMessage(itemName: string, itemType: DeleteItemType): string {
  if (itemType === "parfum") {
    return `"${itemName}" bakal dihapus permanen — review/vote/koleksi yang nempel ikut kehapus dan gak bisa dibatalin.`;
  }
  if (itemType === "artikel") {
    return `"${itemName}" akan dihapus permanen beserta isinya`;
  }
  return `"${itemName}" akan dihapus permanen`;
}

export default function DeleteButton({ endpoint, itemName, itemType }: Props) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error ?? "Gagal hapus.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal hapus.");
      setIsDeleting(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setConfirmOpen(true)}
        disabled={isDeleting}
        title="Hapus"
        aria-label={`Hapus ${itemName}`}
        className="w-11 h-11 flex items-center justify-center rounded-lg text-danger hover:bg-danger/10 transition-colors bg-transparent border-none cursor-pointer disabled:opacity-40"
      >
        <Trash2 size={16} />
      </button>

      <ConfirmDialog
        open={confirmOpen}
        title="Yakin mau hapus?"
        message={getConfirmationMessage(itemName, itemType)}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          handleDelete();
        }}
      />
      {error && (
        <div className="text-xs text-danger mt-2">{error}</div>
      )}
    </>
  );
}
