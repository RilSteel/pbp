"use client";
import Button from "@/components/ui/Button";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Note = { id: string; label: string; emoji: string | null; category: string };
type AccordTag = { id: string; name: string };

type ParfumNoteItem = { noteId: string; position: string; note: { id: string; label: string; emoji: string | null } };
type ParfumAccordItem = { tagId: string; order: number; tag: { id: string; name: string } };

type Props = {
  parfumId: string;
  allNotes: Note[];
  allAccordTags: AccordTag[];
  currentNotes: ParfumNoteItem[];
  currentAccords: ParfumAccordItem[];
};

const POSITIONS = [
  { key: "TOP", label: "Top Notes (Head)" },
  { key: "MIDDLE", label: "Middle Notes (Heart)" },
  { key: "BASE", label: "Base Notes" },
] as const;

export default function ParfumNotesAccordsManager({
  parfumId,
  allNotes,
  allAccordTags,
  currentNotes,
  currentAccords,
}: Props) {
  const router = useRouter();
  const [notesByPosition, setNotesByPosition] = useState<Record<string, string[]>>(
    () => {
      const grouped: Record<string, string[]> = { TOP: [], MIDDLE: [], BASE: [] };
      for (const item of currentNotes) {
        grouped[item.position] = (grouped[item.position] ?? []).concat(item.noteId);
      }
      return grouped;
    }
  );
  const [accordIds, setAccordIds] = useState<string[]>(
    () => currentAccords.sort((a, b) => a.order - b.order).map((a) => a.tagId)
  );
  const [saving, setSaving] = useState(false);

  const usedNoteIds = new Set(Object.values(notesByPosition).flat());

  function toggleNote(noteId: string, position: string) {
    setNotesByPosition((prev) => {
      const current = prev[position] ?? [];
      const next = current.includes(noteId)
        ? current.filter((id) => id !== noteId)
        : [...current, noteId];
      return { ...prev, [position]: next };
    });
  }

  function removeAccord(tagId: string) {
    setAccordIds((prev) => prev.filter((id) => id !== tagId));
  }

  function addAccord(tagId: string) {
    if (!accordIds.includes(tagId)) {
      setAccordIds((prev) => [...prev, tagId]);
    }
  }

  async function saveNotes() {
    const notes: Array<{ noteId: string; position: string }> = [];
    for (const [position, ids] of Object.entries(notesByPosition)) {
      for (const noteId of ids) {
        notes.push({ noteId, position });
      }
    }
    const res = await fetch(`/api/admin/parfum/${parfumId}/notes`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data?.error ?? "Gagal simpan notes.");
    }
  }

  async function saveAccords() {
    const accords = accordIds.map((tagId, i) => ({ tagId, order: i }));
    const res = await fetch(`/api/admin/parfum/${parfumId}/accords`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accords }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data?.error ?? "Gagal simpan accords.");
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await Promise.all([saveNotes(), saveAccords()]);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <h2 className="font-[family-name:var(--font-cormorant)] text-2xl text-heading">Notes Pyramid &amp; Accords</h2>

      <div className="space-y-6">
        <h3 className="text-sm font-medium uppercase tracking-wider text-text-muted">Notes Pyramid</h3>
        {POSITIONS.map(({ key, label }) => {
          const selected = notesByPosition[key] ?? [];
          return (
            <div key={key}>
              <p className="text-xs text-text-muted mb-2">{label}</p>
              <div className="flex flex-wrap gap-2">
                {allNotes.map((note) => {
                  const isSelected = selected.includes(note.id);
                  const isUsedElsewhere = !isSelected && usedNoteIds.has(note.id);
                  return (
                    <button
                      key={note.id}
                      type="button"
                      disabled={isUsedElsewhere}
                      onClick={() => toggleNote(note.id, key)}
                      className={`px-3 py-2.5 text-xs rounded-full border transition-colors ${
                        isSelected
                          ? "bg-button-bg text-button-text border-button-bg"
                          : isUsedElsewhere
                            ? "border-border text-text-muted/40 cursor-not-allowed"
                            : "border-border text-text-muted hover:border-primary hover:text-primary"
                      }`}
                    >
                      {note.emoji && <span className="mr-1">{note.emoji}</span>}
                      {note.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-medium uppercase tracking-wider text-text-muted">Accords</h3>
        <div className="flex gap-2">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                addAccord(e.target.value);
                e.target.value = "";
              }
            }}
            className="flex-1 border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="" disabled>Tambah accord...</option>
            {allAccordTags
              .filter((tag) => !accordIds.includes(tag.id))
              .map((tag) => (
                <option key={tag.id} value={tag.id}>{tag.name}</option>
              ))}
          </select>
        </div>
        {accordIds.length === 0 ? (
          <p className="text-xs text-text-muted">Belum ada accord.</p>
        ) : (
          <div className="space-y-1.5">
            {accordIds.map((tagId, index) => {
              const tag = allAccordTags.find((t) => t.id === tagId);
              if (!tag) return null;
              return (
                <div
                  key={tagId}
                  className="flex items-center justify-between bg-surface border border-border rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted/60 w-4">{index + 1}.</span>
                    <span className="text-sm">{tag.name}</span>
                  </div>
                  <div className="flex gap-2">
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccordIds((prev) => {
                            const next = [...prev];
                            [next[index - 1], next[index]] = [next[index], next[index - 1]];
                            return next;
                          });
                        }}
                        aria-label={`Pindahkan accord ${tag.name} ke atas`}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-xs text-text-muted hover:text-heading hover:bg-border/40"
                      >
                        ↑
                      </button>
                    )}
                    {index < accordIds.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccordIds((prev) => {
                            const next = [...prev];
                            [next[index], next[index + 1]] = [next[index + 1], next[index]];
                            return next;
                          });
                        }}
                        aria-label={`Pindahkan accord ${tag.name} ke bawah`}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-xs text-text-muted hover:text-heading hover:bg-border/40"
                      >
                        ↓
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeAccord(tagId)}
                      aria-label={`Hapus accord ${tag.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-xs text-danger hover:text-danger hover:bg-danger/10 ml-1"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Button
        variant="primary"
        disabled={saving}
        onClick={handleSave}
      >
        {saving ? "Menyimpan..." : "Simpan Notes & Accords"}
      </Button>
    </div>
  );
}
