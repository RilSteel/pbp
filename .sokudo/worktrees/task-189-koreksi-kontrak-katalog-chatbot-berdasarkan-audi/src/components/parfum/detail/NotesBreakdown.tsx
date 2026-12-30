type Note = { name: string; emoji: string };
type Notes = { top: Note[]; middle: Note[]; base: Note[] };

export default function NotesBreakdown({ notes }: { notes: Notes }) {
  const layers = [
    {
      label: "Top Notes",
      desc: "Aroma pertama yang tercium (0–30 menit)",
      items: notes.top,
      color: "bg-accent/30 border-accent",
      dot: "bg-success",
    },
    {
      label: "Middle Notes",
      desc: "Karakter utama parfum (30 menit–4 jam)",
      items: notes.middle,
      color: "bg-primary/10 border-primary/20",
      dot: "bg-primary",
    },
    {
      label: "Base Notes",
      desc: "Aroma yang bertahan paling lama (4+ jam)",
      items: notes.base,
      color: "bg-heading/5 border-heading/10",
      dot: "bg-heading",
    },
  ];

  return (
    <div>
      <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">
        Komposisi
      </div>
      <h2 className="font-cormorant text-3xl font-light text-heading mb-8">
        Notes Breakdown
      </h2>

      <div className="flex flex-col gap-4">
        {layers.map((layer) => (
          <div
            key={layer.label}
            className={`border rounded-2xl p-5 ${layer.color}`}
          >
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-2 h-2 rounded-full ${layer.dot}`} />
              <span className="text-sm font-medium text-heading">
                {layer.label}
              </span>
              <span className="text-[0.7rem] text-text-muted">— {layer.desc}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {layer.items.map((note) => (
                <div
                  key={note.name}
                  className="flex items-center gap-1.5 bg-background border border-border rounded-full px-3 py-1.5 text-xs text-text-main"
                >
                  <span>{note.emoji}</span>
                  <span>{note.name}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-5 bg-background border border-border rounded-2xl">
        <div className="text-[0.65rem] tracking-[0.15em] uppercase text-text-muted mb-4 text-center">
          Piramida Aroma
        </div>
        <div className="flex flex-col items-center gap-2">
          {layers.map((layer, i) => (
            <div
              key={layer.label}
              className="flex items-center justify-center gap-2 bg-surface rounded-xl py-2.5 text-xs text-text-main"
              style={{ width: `${100 - i * 15}%` }}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${layer.dot}`} />
              {layer.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
