"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ThumbsUp, PencilIcon, Trash2, BadgeCheck } from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import ReviewComposer from "@/components/parfum/detail/ReviewComposer";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Button from "@/components/ui/Button";
import { formatIndonesianDate, isSafeImageSrc } from "@/lib/format";
import type { ParfumReviewDTO } from "@/lib/api-types";
import { isAdminRole } from "@/lib/roles";
import { REVIEW_TEXT_MAX_LENGTH, reviewTextSchema } from "@/lib/validation";

type Props = {
  parfumId: string;
  reviews: ParfumReviewDTO[];
  rating: number;
  total: number;
};


export default function ReviewSection({ parfumId, reviews: initialReviews, rating: initialRating, total: initialTotal }: Props) {
  const { data: session } = useSession();
  const router = useRouter();
  const [reviews, setReviews] = useState<ParfumReviewDTO[]>(initialReviews);
  const [summary, setSummary] = useState({ rating: initialRating, total: initialTotal });
  const [helpfulLoading, setHelpfulLoading] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editRating, setEditRating] = useState<number | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isAdmin = isAdminRole(session?.user?.role);

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
    return { star, count, pct };
  });

  const handleHelpfulClick = async (reviewId: string) => {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (helpfulLoading.has(reviewId)) return;

    setHelpfulLoading((prev) => new Set(prev).add(reviewId));
    try {
      const res = await fetch(`/api/reviews/${reviewId}/helpful`, { method: "POST" });
      if (!res.ok) throw new Error("Gagal menyimpan vote.");
      const data = await res.json();
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, helpful: data.helpful } : r))
      );
    } catch {
      toast.error("Gagal menyimpan vote. Coba lagi.");
    } finally {
      setHelpfulLoading((prev) => {
        const next = new Set(prev);
        next.delete(reviewId);
        return next;
      });
    }
  };

  const handleNewReview = (review: ParfumReviewDTO) => {
    setReviews((prev) => [review, ...prev]);
    setSummary((prev) => {
      const total = prev.total + 1;
      const rating = Math.round(((prev.rating * prev.total + review.rating) / total) * 10) / 10;
      return { rating, total };
    });
  };

  const startEdit = (review: ParfumReviewDTO) => {
    setEditingId(review.id);
    setEditText(review.text);
    setEditRating(review.rating);
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
    setEditRating(null);
    setEditError(null);
  };

  const saveEdit = async (reviewId: string) => {
    const parsedText = reviewTextSchema.safeParse(editText);
    if (!parsedText.success) {
      setEditError(parsedText.error.issues[0]?.message ?? "Review tidak valid.");
      return;
    }
    try {
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: parsedText.data,
          ...(editRating !== null ? { rating: editRating } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal edit.");
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, text: data.text, rating: data.rating } : r))
      );
      cancelEdit();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Gagal edit.");
    }
  };

  const handleDelete = async (reviewId: string) => {
    setDeletingId(reviewId);
    try {
      const res = await fetch(`/api/reviews/${reviewId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error ?? "Gagal hapus.");
      }
      const removed = reviews.find((r) => r.id === reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (removed) {
        setSummary((prev) => {
          const total = Math.max(prev.total - 1, 0);
          const rating =
            total > 0
              ? Math.round(((prev.rating * prev.total - removed.rating) / total) * 10) / 10
              : 0;
          return { rating, total };
        });
      }
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Gagal hapus.");
    } finally {
      setDeletingId(null);
      setDeleteTargetId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">
            Dari Pengguna
          </div>
          <h2 className="font-cormorant text-3xl font-light text-heading">
            Ulasan & Review
          </h2>
        </div>

        <div className="flex items-center gap-4 bg-background border border-border rounded-2xl px-6 py-4">
          <div className="text-center">
            <div className="font-cormorant text-5xl font-light text-heading">
              {summary.rating}
            </div>
            <div className="text-warning text-sm mt-0.5">★★★★★</div>
            <div className="text-[0.7rem] text-text-muted mt-1">
              {summary.total.toLocaleString()} ulasan
            </div>
          </div>
          <div className="w-px h-16 bg-border" />
          <div className="flex flex-col gap-1.5">
            {distribution.map(({ star, pct }) => (
              <div key={star} className="flex items-center gap-2">
                <span className="text-[0.65rem] text-text-muted w-3">{star}</span>
                <div className="w-24 h-1.5 bg-surface rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gold rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ReviewComposer parfumId={parfumId} onSubmit={handleNewReview} />

      <div className="flex flex-col gap-6">
        {reviews.map((review) => {
          const isAuthor = session?.user?.id === review.userId;
          const canDelete = isAuthor || isAdmin;

          return (
            <div
              key={review.id}
              className="bg-background border border-border rounded-2xl p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4 sm:flex-nowrap">
                <div className="flex items-center gap-3">
                  {isSafeImageSrc(review.avatar) ? (
                    <Image
                      src={review.avatar}
                      alt={review.user}
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium text-primary">
                      {review.avatar}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-medium text-heading">
                      {review.user}
                    </div>
                    <div className="text-[0.7rem] text-text-muted">
                      {formatIndonesianDate(review.date)}
                    </div>
                  </div>
                  {review.verifiedPurchase && (
                    <span
                      className="inline-flex items-center gap-1 text-[0.65rem] font-medium tracking-wide text-primary bg-primary/10 border border-primary/20 rounded-full px-2.5 py-0.5 ml-1 self-start"
                      title="Review ini ditulis oleh pembeli terverifikasi"
                    >
                      <BadgeCheck size={11} />
                      Pembelian Terverifikasi
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-warning text-sm">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </div>
                  {canDelete && editingId !== review.id && (
                    <div className="flex items-center gap-1 ml-2">
                      {isAuthor && (
                      <Button
                        asChild
                        variant="secondary"
                        className="min-h-11 min-w-11 shrink-0 bg-transparent border-none p-0 text-text-muted hover:bg-transparent hover:text-primary active:bg-transparent active:text-primary"
                      >
                        <button
                          type="button"
                          onClick={() => startEdit(review)}
                          title="Edit review"
                          aria-label={`Edit review dari ${review.user}`}
                        >
                          <PencilIcon size={13} />
                        </button>
                      </Button>
                      )}
                      <Button
                        asChild
                        variant="danger"
                        className="min-h-11 min-w-11 shrink-0 bg-transparent border-none p-0 text-danger hover:bg-transparent hover:text-danger active:bg-transparent active:text-danger disabled:opacity-40"
                      >
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(review.id)}
                          disabled={deletingId === review.id}
                          title="Hapus review"
                          aria-label={`Hapus review dari ${review.user}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {editingId === review.id ? (
                <div className="mb-4">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    maxLength={REVIEW_TEXT_MAX_LENGTH}
                    rows={4}
                    className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors resize-none mb-2"
                  />
                  <div className="flex items-center gap-3">
                    <Button variant="primary" size="sm" className="px-5 py-2 text-sm font-medium rounded-full" onClick={() => saveEdit(review.id)}>
                      Simpan
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="min-h-11 min-w-11 shrink-0 bg-transparent border border-border text-text-muted px-5 py-2 text-sm font-medium rounded-full cursor-pointer hover:border-primary hover:text-primary transition-colors"
                    >
                      <button type="button" onClick={cancelEdit}>
                        Batal
                      </button>
                    </Button>
                    {editError && (
                      <span className="text-xs text-danger">{editError}</span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-text-muted mb-4">
                  {review.text}
                </p>
              )}

              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => handleHelpfulClick(review.id)}
                disabled={helpfulLoading.has(review.id)}
                className="flex items-center gap-1.5 text-xs border rounded-full px-3 py-1.5 cursor-pointer transition-all duration-200 bg-transparent disabled:opacity-50 hover:border-primary hover:text-primary"
              >
                <ThumbsUp size={12} />
                Membantu ({review.helpful})
              </Button>
            </div>
          );
        })}
      </div>

      {deleteError && (
        <div className="text-xs text-danger mt-4">{deleteError}</div>
      )}

      <ConfirmDialog
        open={deleteTargetId !== null}
        title="Hapus review?"
        message="Review ini bakal dihapus permanen dan gak bisa dibatalkan."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        onCancel={() => {
          setDeleteTargetId(null);
          setDeleteError(null);
        }}
        onConfirm={() => {
          if (deleteTargetId) handleDelete(deleteTargetId);
        }}
      />
    </div>
  );
}