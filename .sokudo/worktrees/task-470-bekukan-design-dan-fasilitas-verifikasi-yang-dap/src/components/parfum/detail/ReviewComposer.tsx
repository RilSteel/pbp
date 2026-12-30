"use client";

import { useEffect, useRef, useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import Image from "next/image";
import { LogIn, LogOut, Star } from "lucide-react";
import { isSafeImageSrc } from "@/lib/format";
import Button from "@/components/ui/Button";
import type { ParfumReviewDTO } from "@/lib/api-types";
import {
  REVIEW_TEXT_MAX_LENGTH,
  REVIEW_TEXT_MIN_LENGTH,
  reviewTextSchema,
} from "@/lib/validation";

type Props = {
  parfumId: string;
  onSubmit: (review: ParfumReviewDTO) => void;
};

export default function ReviewComposer({ parfumId, onSubmit }: Props) {
  const { data: session, status } = useSession();
  const isLoggedIn = status === "authenticated";
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState("");
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submittedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (submittedTimerRef.current) clearTimeout(submittedTimerRef.current);
    };
  }, []);

  const parsedText = reviewTextSchema.safeParse(text);
  const isValid = rating > 0 && parsedText.success;
  const avatarFallback = session?.user?.name?.charAt(0).toUpperCase() ?? "?";
  const avatarValue = session?.user?.image ?? avatarFallback;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const submittedText = reviewTextSchema.safeParse(text);
    if (!submittedText.success) {
      setSubmitError(submittedText.error.issues[0]?.message ?? "Review tidak valid.");
      return;
    }
    if (rating <= 0 || !session?.user || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parfumId, rating, text: submittedText.data }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error ?? "Gagal ngirim review, coba lagi.");
      }

      onSubmit(data as ParfumReviewDTO);

      setRating(0);
      setText("");
      setJustSubmitted(true);
      submittedTimerRef.current = setTimeout(() => setJustSubmitted(false), 3000);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Gagal ngirim review, coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div
        id="review-composer"
        className="bg-background border border-border rounded-2xl px-6 py-8 mb-8 h-[140px] animate-pulse scroll-mt-24"
      />
    );
  }

  if (!isLoggedIn) {
    return (
      <div
        id="review-composer"
        className="bg-background border border-border rounded-2xl px-6 py-8 mb-8 text-center scroll-mt-24"
      >
        <p className="text-sm text-text-muted mb-4">
          Masuk dulu buat nulis review parfum ini.
        </p>
        <Button variant="primary" className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-full" onClick={() => signIn("google")}>
          <LogIn size={14} />
          Masuk dengan Google
        </Button>
      </div>
    );
  }

  return (
    <div
      id="review-composer"
      className="bg-background border border-border rounded-2xl px-6 py-6 mb-8 scroll-mt-24"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2 text-xs text-text-muted">
          {isSafeImageSrc(avatarValue) ? (
            <Image
              src={avatarValue}
              alt=""
              width={28}
              height={28}
              className="w-7 h-7 rounded-full object-cover"
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-sm">
              {avatarValue}
            </span>
          )}
          Masuk sebagai{" "}
          <span className="text-heading font-medium">{session?.user?.name}</span>
        </div>
        <button
          onClick={() => signOut()}
          className="inline-flex items-center gap-1 text-[0.7rem] text-text-muted hover:text-primary transition-colors bg-transparent border-none cursor-pointer"
        >
          <LogOut size={12} />
          Keluar
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-2">
            Rating kamu
          </label>
          <div className="flex gap-1" onMouseLeave={() => setHoverRating(0)}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                className="bg-transparent border-none cursor-pointer p-0.5"
                aria-label={`Beri rating ${star} bintang`}
              >
                <Star
                  size={22}
                  className={
                    star <= (hoverRating || rating)
                      ? "fill-gold text-warning"
                      : "fill-transparent text-border"
                  }
                />
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label
            htmlFor="review-text"
            className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-2"
          >
            Ceritain pengalaman kamu
          </label>
          <textarea
            id="review-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={REVIEW_TEXT_MAX_LENGTH}
            rows={4}
            placeholder="Gimana longevity-nya? Cocok dipakai kapan? dst."
            className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors resize-none"
          />
          <div className="text-[0.7rem] text-text-muted mt-1 text-right">
            {text.trim().length}/{REVIEW_TEXT_MAX_LENGTH} karakter, minimum {REVIEW_TEXT_MIN_LENGTH}
          </div>
        </div>

        <Button variant="primary" className="px-8 py-3 text-sm font-medium rounded-full disabled:opacity-40 disabled:cursor-not-allowed" disabled={!isValid || isSubmitting} type="submit">
          {isSubmitting ? "Mengirim..." : "Kirim Review"}
        </Button>

        {justSubmitted && (
          <span className="ml-3 text-xs text-primary">
            Terima kasih! Review kamu berhasil ditambahkan.
          </span>
        )}
        {submitError && (
          <span className="ml-3 text-xs text-danger">{submitError}</span>
        )}
      </form>
    </div>
  );
}
