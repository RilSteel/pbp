"use client";

import { useState } from "react";
import NoteChip from "@/components/ui/NoteChip";
import Link from "next/link";

const notes = [
  { label: "Rose", emoji: "🌹" },
  { label: "Oud", emoji: "🪵" },
  { label: "Bergamot", emoji: "🍋" },
  { label: "Vetiver", emoji: "🌿" },
  { label: "Jasmine", emoji: "🌸" },
  { label: "Ambergris", emoji: "🌊" },
  { label: "Sandalwood", emoji: "🫚" },
  { label: "Tonka Bean", emoji: "🌰" },
  { label: "Saffron", emoji: "🧄" },
  { label: "Vanilla", emoji: "🍦" },
  { label: "Cedar", emoji: "🌲" },
  { label: "Black Pepper", emoji: "🌶️" },
  { label: "Neroli", emoji: "🍊" },
  { label: "Musk", emoji: "🌬️" },
  { label: "Peach", emoji: "🍑" },
  { label: "Patchouli", emoji: "🌱" },
  { label: "Iris", emoji: "🪷" },
  { label: "Labdanum", emoji: "🫐" },
];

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

      <div className="flex min-w-0 max-w-full flex-wrap gap-3 relative z-10">
        {notes.map((note) => (
          <NoteChip
            key={note.label}
            label={note.label}
            emoji={note.emoji}
            active={activeNote === note.label}
            onClick={() => setActiveNote(note.label)}
          />
        ))}
      </div>

      {activeNote && (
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
      )}
    </section>
  );
}
