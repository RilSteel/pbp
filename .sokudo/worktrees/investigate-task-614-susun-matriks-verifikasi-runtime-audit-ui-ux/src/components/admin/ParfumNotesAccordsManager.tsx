"use client";
import Button from "@/components/ui/Button";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Note = { id: string; label: string; emoji: string | null; category: string };
type AccordTag = { id: string; name: string };

type ParfumNoteItem = { noteId: string; position: string; note: { id: string; label: string; emoji: string | null } };
type ParfumAccordItem = { tagId: string; order: number; tag: { id: string; name: string } };
type NotePosition = "TOP" | "MIDDLE" | "BASE";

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

const POSITION_LABELS = Object.fromEntries(
  POSITIONS.map(({ key, label }) => [key, label]),
) as Record<NotePosition, string>;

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
  const [noteQuery, setNoteQuery] = useState("");
  const [notePosition, setNotePosition] = useState<NotePosition>("TOP");
  const [draftNoteIds, setDraftNoteIds] = useState<string[]>([]);

  const usedNoteIds = new Set(Object.values(notesByPosition).flat());
  const notesById = new Map(allNotes.map((note) => [note.id, note]));
  const normalizedQuery = noteQuery.trim().toLocaleLowerCase("id-ID");
  const noteResults = normalizedQuery
    ? allNotes.filter((note) =>
        !usedNoteIds.has(note.id)
        && note.label.toLocaleLowerCase("id-ID").includes(normalizedQuery)
      )
    : [];

  function removeNote(noteId: string, position: NotePosition) {
    setNotesByPosition((prev) => {
      const current = prev[position] ?? [];
      return { ...prev, [position]: current.filter((id) => id !== noteId) };
    });
  }

  function updateDraftNote(noteId: string, checked: boolean) {
    if (usedNoteIds.has(noteId)) return;
    setDraftNoteIds((prev) => {
      if (checked) return prev.includes(noteId) ? prev : [...prev, noteId];
      return prev.filter((id) => id !== noteId);
    });
  }

  function addDraftNotes() {
    setNotesByPosition((prev) => {
      const installedIds = new Set(Object.values(prev).flat());
      const addableIds = draftNoteIds.filter((noteId) => !installedIds.has(noteId));
      if (addableIds.length === 0) return prev;
      return {
        ...prev,
        [notePosition]: [...(prev[notePosition] ?? []), ...addableIds],
      };
    });
    setDraftNoteIds([]);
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

        <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.45fr)]">
            <div className="min-w-0">
              <label htmlFor="notes-search" className="mb-1 block text-xs text-text-muted">
                Cari notes
              </label>
              <input
                id="notes-search"
                type="search"
                value={noteQuery}
                onChange={(event) => setNoteQuery(event.target.value)}
                placeholder="Cari berdasarkan nama notes"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="notes-position" className="mb-1 block text-xs text-text-muted">
                Tambahkan ke posisi
              </label>
              <select
                id="notes-position"
                value={notePosition}
                onChange={(event) => setNotePosition(event.target.value as NotePosition)}
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                {POSITIONS.map(({ key, label }) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="sr-only">Hasil pencarian notes</legend>
            {!normalizedQuery ? (
              <p className="text-xs text-text-muted" role="status">Cari notes untuk menampilkan hasil.</p>
            ) : noteResults.length === 0 ? (
              <p className="text-xs text-text-muted" role="status">Tidak ada notes tersedia untuk pencarian ini.</p>
            ) : (
              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                {noteResults.map((note) => (
                  <label
                    key={note.id}
                    htmlFor={`note-result-${note.id}`}
                    className="flex min-w-0 cursor-pointer items-start gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main transition-colors hover:border-primary"
                  >
                    <input
                      id={`note-result-${note.id}`}
                      type="checkbox"
                      checked={draftNoteIds.includes(note.id)}
                      onChange={(event) => updateDraftNote(note.id, event.target.checked)}
                      className="mt-0.5 size-4 shrink-0 accent-primary focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
                    />
                    <span className="min-w-0 break-words">
                      {note.emoji && <span className="mr-1" aria-hidden="true">{note.emoji}</span>}
                      {note.label}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <div className="space-y-2" aria-live="polite">
            <p className="text-xs font-medium text-text-main">Notes terpilih ({draftNoteIds.length})</p>
            {draftNoteIds.length === 0 ? (
              <p className="text-xs text-text-muted">Belum ada pilihan notes.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {draftNoteIds.map((noteId) => {
                  const note = notesById.get(noteId);
                  if (!note) return null;
                  return (
                    <Button
                      key={noteId}
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => updateDraftNote(noteId, false)}
                      aria-label={`Lepas ${note.label} dari pilihan`}
                      className="max-w-full"
                    >
                      <span className="break-words text-left">{note.label} ✕</span>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="primary"
            disabled={draftNoteIds.length === 0}
            onClick={addDraftNotes}
            aria-label={`Tambahkan ${draftNoteIds.length} notes ke ${POSITION_LABELS[notePosition]}`}
            className="w-full sm:w-auto"
          >
            Tambahkan ({draftNoteIds.length})
          </Button>
        </div>

        {POSITIONS.map(({ key, label }) => {
          const selected = notesByPosition[key] ?? [];
          return (
            <div key={key} className="space-y-2">
              <p className="text-xs text-text-muted mb-2">{label}</p>
              {selected.length === 0 ? (
                <p className="text-xs text-text-muted">Belum ada notes.</p>
              ) : (
                <div className="space-y-1.5">
                  {selected.map((noteId) => {
                    const note = notesById.get(noteId);
                    if (!note) return null;
                    return (
                      <div
                        key={noteId}
                        className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
                      >
                        <span className="min-w-0 flex-1 break-words text-sm text-text-main">
                          {note.emoji && <span className="mr-1" aria-hidden="true">{note.emoji}</span>}
                          {note.label}
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => removeNote(noteId, key)}
                          aria-label={`Lepas ${note.label} dari ${POSITION_LABELS[key]}`}
                          className="shrink-0"
                        >
                          Lepas
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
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
