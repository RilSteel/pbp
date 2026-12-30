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
      <div className="flex items-center justify-between mb-8">
        <h2 className="font-[family-name:var(--font-cormorant)] text-3xl font-light text-heading">
          Longevity & Projection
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
              <div className="flex justify-between items-center mb-2">
                <div>
                  <span className="text-sm font-medium text-heading">{d.label}</span>
                  <span className="text-xs text-text-muted ml-2">— {d.desc}</span>
                </div>
                <span className="text-sm font-medium text-primary">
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
        <button
          onClick={() => signIn("google")}
          className="text-xs text-primary hover:underline"
        >
          Masuk buat kasih vote performa kamu
        </button>
      )}

      {isLoggedIn && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="border border-border text-text-main px-5 py-2.5 text-sm font-medium rounded-full hover:border-primary hover:text-primary transition-colors"
        >
          Kasih Vote Performa Kamu
        </button>
      )}

      {justVoted && (
        <span className="text-xs text-primary">Terima kasih! Vote kamu udah masuk.</span>
      )}

      {isLoggedIn && showForm && (
        <div className="bg-background border border-border rounded-2xl p-5 flex flex-col gap-5">
          {DIMENSIONS.map((d) => (
            <div key={d.key}>
              <div className="text-xs font-medium text-heading mb-2">{d.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {d.scale.map((label, i) => {
                  const score = i + 1;
                  const active = selection[d.key] === score;
                  return (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setSelection((s) => ({ ...s, [d.key]: score }))}
                      className={`text-[0.7rem] px-3 py-1.5 rounded-full border transition-colors ${
                        active
                          ? "bg-primary text-white border-primary"
                          : "border-border text-text-muted hover:border-primary hover:text-primary"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex items-center gap-3 pt-1">
            <Button
              variant="primary"
              onClick={handleVote}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Mengirim..." : "Kirim Vote"}
            </Button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-text-muted hover:text-primary"
            >
              Batal
            </button>
            {error && <span className="text-xs text-danger">{error}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
