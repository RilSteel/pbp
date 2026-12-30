"use client";

import { useState } from "react";
import Link from "next/link";
import NotesCarousel from "@/components/home/NotesCarousel";

const notes = [
  "Rose",
  "Oud",
  "Bergamot",
  "Vetiver",
  "Jasmine",
  "Ambergris",
  "Sandalwood",
  "Tonka Bean",
  "Saffron",
  "Vanilla",
  "Cedar",
  "Black Pepper",
  "Neroli",
  "Musk",
  "Peach",
  "Patchouli",
  "Iris",
  "Labdanum",
].map((label) => ({ id: label, label }));

export default function NotesExplorer() {
  const [activeNote, setActiveNote] = useState("Rose");

  return (
    <section className="px-8 md:px-12 py-24 bg-surface-soft dark:bg-surface relative overflow-hidden">
      <div
        className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(74, 71, 68, 0.08) 0%, transparent 70%)",
        }}
      />

      <div className="flex min-w-0 max-w-full flex-wrap justify-between items-end gap-6 mb-12 relative z-10">
        <div className="min-w-0 max-w-full">
          <div className="text-sm font-medium text-text-muted mb-2">
            Eksplorasi
          </div>
          <h2 className="max-w-full font-cormorant text-4xl md:text-5xl font-light text-heading leading-tight [overflow-wrap:anywhere]">
            Jelajahi Berdasarkan
            <br />
            Notes Favoritmu
          </h2>
        </div>
        <Link
          href="/notes"
          className="hidden md:flex items-center gap-2 text-sm text-text-muted no-underline hover:text-primary hover:underline transition-colors whitespace-nowrap"
        >
          Semua Notes
        </Link>
      </div>

      <div className="min-w-0 max-w-full relative z-10">
        <NotesCarousel
          items={notes}
          activeId={activeNote}
          onSelect={setActiveNote}
          label="Pilih note"
          fadeFrom="from-surface-soft"
        />
      </div>

      <div className="mt-8 min-w-0 max-w-full relative z-10">
        <p className="max-w-full text-sm text-text-muted [overflow-wrap:anywhere]">
          Note pilihan:{" "}
          <span className="text-heading font-medium">{activeNote}</span>.{" "}
          <Link
            href={`/notes/${activeNote.toLowerCase().replaceAll(" ", "-")}`}
            className="text-primary underline hover:text-accent transition-colors"
          >
            Lihat parfum
          </Link>
        </p>
      </div>
    </section>
  );
}