"use client";

export const ARTIKEL_SORT_OPTIONS = [
  { value: "newest", label: "Terbaru" },
  { value: "terpopuler", label: "Terpopuler" },
  { value: "paling-dibaca", label: "Paling Banyak Dibaca" },
] as const;

export type ArtikelSort = (typeof ARTIKEL_SORT_OPTIONS)[number]["value"];

type ArtikelFilterProps = {
  tags: string[];
  active: string;
  onChange: (tag: string) => void;
  sort: ArtikelSort;
  onSortChange: (sort: ArtikelSort) => void;
  resultCount: number;
};

export default function ArtikelFilter({
  tags,
  active,
  onChange,
  sort,
  onSortChange,
  resultCount,
}: ArtikelFilterProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag}
              onClick={() => onChange(tag)}
              className={`
                px-4 py-2 rounded-full text-xs font-medium tracking-wide border
                cursor-pointer transition-all duration-200
                ${active === tag
                  ? "bg-button-bg text-button-text border-button-bg"
                  : "bg-transparent text-text-muted border-border hover:border-primary hover:text-primary"
                }
              `}
            >
              {tag}
            </button>
          ))}
        </div>

        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as ArtikelSort)}
          className="text-xs text-text-muted border border-border rounded-full px-4 py-2 bg-background cursor-pointer focus:outline-none focus:border-primary transition-colors appearance-none"
        >
          {ARTIKEL_SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-text-muted">
        Menampilkan{" "}
        <span className="text-heading font-medium">{resultCount}</span>{" "}
        artikel
        {active !== "Semua" && (
          <span>
            {" "}dalam kategori{" "}
            <span className="text-primary font-medium">{active}</span>
          </span>
        )}
      </p>
    </div>
  );
}
