"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

type Suggestion = {
  slug: string;
  name: string;
  brand: string;
  emoji: string;
  rating: number;
};

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

export default function SearchSuggest({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < MIN_QUERY_LENGTH) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("suggest gagal");
      const data = await res.json();
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setOpen(true);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => fetchSuggestions(query), DEBOUNCE_MS);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [query, fetchSuggestions]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  function submit(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault();
        setOpen(false);
        router.push(`/parfum/${items[activeIndex].slug}`);
      }
    }
  }

  const inputCls =
    "flex items-center gap-2 bg-surface border border-border rounded-full px-4 py-2 text-xs text-text-muted hover:border-primary transition-colors duration-200";

  return (
    <div ref={containerRef} className={mobile ? "relative w-full" : "relative"}>
      <form
        action="/search"
        onSubmit={(e) => {
          const fd = new FormData(e.currentTarget);
          const q = String(fd.get("q") ?? "");
          if (q.trim()) return;
          e.preventDefault();
        }}
        className={mobile ? `${inputCls} w-full` : inputCls}
      >
        <Search size={14} />
        <input
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Cari parfum..."
          aria-label="Cari parfum, brand, atau note"
          aria-expanded={open}
          aria-controls="search-suggestions"
          aria-haspopup="listbox"
          role="combobox"
          className={`bg-transparent border-none outline-none text-xs text-text-muted placeholder:text-text-muted/60 ${mobile ? "w-full" : "w-28"}`}
        />
        {loading && (
          <span className="w-3 h-3 rounded-full border border-text-muted/40 border-t-primary animate-spin" />
        )}
      </form>

      {open && query.trim().length >= MIN_QUERY_LENGTH && (
        <ul
          id="search-suggestions"
          role="listbox"
          className="absolute top-full left-0 right-0 mt-2 z-50 bg-background border border-border rounded-2xl shadow-lg overflow-hidden text-left"
        >
          {items.length === 0 ? (
            <li className="px-5 py-4 text-sm text-text-muted">
              Tidak ada hasil untuk &quot;{query}&quot;.
            </li>
          ) : (
            <>
              {items.map((item, i) => (
                <li key={item.slug} role="option" aria-selected={activeIndex === i}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(`/parfum/${item.slug}`);
                    }}
                    onMouseEnter={() => setActiveIndex(i)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left no-underline transition-colors ${
                      activeIndex === i ? "bg-surface" : ""
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sm bg-surface flex-none border border-border">
                      {item.emoji}
                    </span>
                    <span className="flex flex-col min-w-0 flex-1">
                      <span className="text-sm text-heading truncate">{item.name}</span>
                      <span className="text-xs text-text-muted truncate">{item.brand}</span>
                    </span>
                    <span className="text-xs text-text-muted flex-none">
                      ★{Number(item.rating).toFixed(1)}
                    </span>
                  </button>
                </li>
              ))}
              <li className="border-t border-border">
                <button
                  type="button"
                  className="w-full px-4 py-3 text-xs text-primary hover:bg-surface transition-colors"
                  onClick={() => submit(query)}
                >
                  Lihat semua hasil ({total})
                </button>
              </li>
            </>
          )}
        </ul>
      )}
    </div>
  );
}