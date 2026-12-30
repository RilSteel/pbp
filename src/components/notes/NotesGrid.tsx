"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";

type Note = {
  label: string;
  emoji: string;
  imageUrl?: string | null;
  category: string;
  description: string;
  color: string;
  accent: string;
  parfumCount: number;
};

type Props = {
  notes: Note[];
  categories: string[];
};

export default function NotesGrid({ notes, categories }: Props) {
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [search, setSearch] = useState("");

  const filtered = notes.filter((note) => {
    const matchCategory =
      activeCategory === "Semua" || note.category === activeCategory;
    const matchSearch = note.label
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const grouped = categories.slice(1).reduce((acc, cat) => {
    const items = filtered.filter((n) => n.category === cat);
    if (items.length > 0) acc[cat] = items;
    return acc;
  }, {} as Record<string, Note[]>);

  return (
    <div className="px-8 md:px-12 py-12">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-10">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`
                px-4 py-2 rounded-full text-xs font-medium tracking-wide border
                cursor-pointer transition-all duration-200
                ${activeCategory === cat
                  ? "bg-button-bg text-button-text border-button-bg"
                  : "bg-transparent text-text-muted border-border hover:border-primary hover:text-primary"
                }
              `}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-surface border border-border rounded-full px-4 py-2.5 min-w-[200px]">
          <span className="text-text-muted text-sm">🔍</span>
          <input
            type="text"
            placeholder="Cari note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-xs text-heading placeholder:text-text-muted focus:outline-none w-full"
          />
        </div>
      </div>

      <p className="text-xs text-text-muted mb-8">
        Menampilkan{" "}
        <span className="text-heading font-medium">{filtered.length}</span>{" "}
        notes
        {activeCategory !== "Semua" && (
          <span>
            {" "}dalam kategori{" "}
            <span className="text-primary font-medium">{activeCategory}</span>
          </span>
        )}
      </p>

      {activeCategory === "Semua" ? (
        <div className="flex flex-col gap-14">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <div className="flex items-center gap-4 mb-6">
                <h2 className="font-cormorant text-2xl font-light text-heading">
                  {category}
                </h2>
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-text-muted">{items.length} notes</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {items.map((note) => (
                  <NoteCard key={note.label} note={note} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((note) => (
            <NoteCard key={note.label} note={note} />
          ))}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-24">
          <div className="text-5xl mb-4">🌿</div>
          <p className="font-cormorant text-2xl font-light text-heading mb-2">
            Note tidak ditemukan
          </p>
          <p className="text-sm text-text-muted">
            Coba kata kunci lain atau pilih kategori yang berbeda
          </p>
        </div>
      )}
    </div>
  );
}

function NoteCard({ note }: { note: Note }) {
  return (
    <Link
      href={`/notes/${note.label.toLowerCase().replaceAll(" ", "-")}`}
      className="group block bg-background border border-border rounded-2xl p-5 no-underline cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(39,102,120,0.08)]"
    >
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center text-2xl mb-4 transition-transform duration-300 group-hover:scale-110 overflow-hidden"
        style={note.imageUrl ? undefined : { backgroundColor: `${note.accent}18` }}
      >
        {isSafeImageSrc(note.imageUrl) ? (
          <Image src={cldUrl(note.imageUrl, 120)} alt={note.label} width={56} height={56} className="w-full h-full object-cover" />
        ) : (
          <span className="font-cormorant text-2xl font-semibold text-heading">{note.label.charAt(0).toUpperCase()}</span>
        )}
      </div>

      <div className="font-cormorant text-xl font-semibold text-heading mb-1 group-hover:text-primary transition-colors duration-200">
        {note.label}
      </div>

      <div
        className="inline-block text-[0.6rem] tracking-[0.12em] uppercase font-medium px-2 py-0.5 rounded-full mb-3"
        style={{ backgroundColor: `${note.accent}15`, color: note.accent }}
      >
        {note.category}
      </div>

      <p className="text-xs leading-relaxed text-text-muted mb-4 line-clamp-2">
        {note.description}
      </p>

      <div className="flex items-center justify-between pt-3 border-t border-border">
        <span className="text-xs text-text-muted">
          {note.parfumCount} parfum
        </span>
        <span
          className="text-xs font-medium transition-colors duration-200 group-hover:text-primary"
          style={{ color: note.accent }}
        >
          Jelajahi
        </span>
      </div>
    </Link>
  );
}
