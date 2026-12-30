"use client";
import Button from "@/components/ui/Button";

import { useEffect, useRef, useState } from "react";
import { useSession, signIn } from "next-auth/react";

type Aggregate = {
  longevity: number | null;
  sillage: number | null;
  projection: number | null;
};

type Props = {
  parfumId: string;
  initialAggregate: Aggregate;
  initialTotalVotes: number;
};

const DIMENSIONS = [
  {
    key: "longevity" as const,
    label: "Longevity",
    desc: "Daya tahan aroma",
    scale: ["Lemah", "Sedang", "Tahan Lama", "Sangat Tahan Lama", "Awet Seharian"],
  },
  {
    key: "sillage" as const,
    label: "Sillage",
    desc: "Jejak aroma yang ditinggalkan",
    scale: ["Dekat di Kulit", "Sedang", "Kuat", "Sangat Kuat", "Memenuhi Ruangan"],
  },
  {
    key: "projection" as const,
    label: "Projection",
    desc: "Seberapa jauh aroma menyebar",
    scale: ["Minim", "Sedang", "Jauh", "Sangat Jauh", "Menyebar Luas"],
  },
];

export default function PerformanceVoter({ parfumId, initialAggregate, initialTotalVotes }: Props) {
  const { status } = useSession();
  const isLoggedIn = status === "authenticated";

  const [aggregate, setAggregate] = useState<Aggregate>(initialAggregate);
  const [totalVotes, setTotalVotes] = useState(initialTotalVotes);
  const [selection, setSelection] = useState<{ longevity: number; sillage: number; projection: number }>({
    longevity: 3,
    sillage: 3,
    projection: 3,
  });
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justVoted, setJustVoted] = useState(false);
  const votedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (votedTimerRef.current) clearTimeout(votedTimerRef.current);
    };
  }, []);

  async function handleVote() {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/performance-votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parfumId, ...selection }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Gagal ngirim vote, coba lagi.");

      setAggregate(data.aggregate);
      setTotalVotes(data.aggregate.totalVotes);
      setShowForm(false);
      setJustVoted(true);
      votedTimerRef.current = setTimeout(() => setJustVoted(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal ngirim vote, coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">Performa</div>
      <div className="flex flex-col items-start gap-2 mb-8 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-[family-name:var(--font-cormorant)] text-3xl font-light text-heading">
          Performa Aroma
        </h2>
        {totalVotes > 0 && (
          <span className="text-xs text-text-muted">{totalVotes} vote pengguna</span>
        )}
      </div>

      <div className="flex flex-col gap-6 mb-6">
        {DIMENSIONS.map((d) => {
          const value = aggregate[d.key];
          return (
            <div key={d.key}>
              <div className="flex flex-col items-start gap-1 mb-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <span className="text-sm font-medium text-heading">{d.label}</span>
                  <span className="text-xs text-text-muted ml-2 break-words">: {d.desc}</span>
                </div>
                <span className="shrink-0 text-sm font-medium text-primary">
                  {value === null ? "Belum ada data" : `${value}%`}
                </span>
              </div>
              <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-700"
                  style={{ width: `${value ?? 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {!isLoggedIn && status !== "loading" && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => signIn("google")}
        >
          Masuk buat kasih vote performa kamu
        </Button>
      )}

      {isLoggedIn && !showForm && (
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => setShowForm(true)}
        >
          Kasih Vote Performa Kamu
        </Button>
      )}

      {justVoted && (
        <span className="text-xs text-primary">Terima kasih! Vote kamu udah masuk.</span>
      )}

      {isLoggedIn && showForm && (
        <div className="bg-background border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-5">
          {DIMENSIONS.map((d) => (
            <div
              key={d.key}
              role="group"
              aria-labelledby={`performance-${d.key}-label`}
            >
              <div
                id={`performance-${d.key}-label`}
                className="text-xs font-medium text-heading mb-2"
              >
                {d.label}
              </div>
              <div className="flex flex-wrap gap-2">
                {d.scale.map((label, i) => {
                  const score = i + 1;
                  const active = selection[d.key] === score;
                  return (
                    <Button
                      key={score}
                      type="button"
                      variant={active ? "primary" : "secondary"}
                      size="sm"
                      aria-pressed={active}
                      onClick={() => setSelection((s) => ({ ...s, [d.key]: score }))}
                      className="whitespace-normal text-center"
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleVote}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Mengirim..." : "Kirim Vote"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowForm(false)}
            >
              Batal
            </Button>
            {error && <span className="w-full text-xs text-danger">{error}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
