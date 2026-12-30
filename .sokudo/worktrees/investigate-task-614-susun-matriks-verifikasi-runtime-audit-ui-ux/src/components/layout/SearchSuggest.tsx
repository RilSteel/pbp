"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import Button from "@/components/ui/Button";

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
  const [error, setError] = useState(false);
  const instanceId = useId();
  const comboboxId = `${instanceId}-search-combobox`;
  const listboxId = `${instanceId}-search-suggestions`;
  const errorId = `${instanceId}-search-suggestions-error`;
  const containerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < MIN_QUERY_LENGTH) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      setOpen(false);
      setActiveIndex(-1);
      setError(false);
      return;
    }
    setLoading(true);
    setOpen(false);
    setActiveIndex(-1);
    setError(false);
    try {
      const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("suggest gagal");
      const data = await res.json();
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setError(false);
      setOpen(true);
    } catch {
      setItems([]);
      setTotal(0);
      setActiveIndex(-1);
      setError(true);
      setOpen(true);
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
    function closePopup() {
      setOpen(false);
      setActiveIndex(-1);
    }
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closePopup();
      }
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") closePopup();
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
    setActiveIndex(-1);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    const hasNavigableItems =
      !loading &&
      !error &&
      query.trim().length >= MIN_QUERY_LENGTH &&
      items.length > 0;

    if (e.key === "ArrowDown") {
      if (!hasNavigableItems) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : -1));
    } else if (e.key === "ArrowUp") {
      if (!hasNavigableItems) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (open && hasNavigableItems && activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
        router.push(`/parfum/${items[activeIndex].slug}`);
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const inputCls =
    "flex min-w-0 items-center gap-2 bg-surface border border-border rounded-full px-4 text-xs text-text-muted hover:border-primary transition-colors duration-200";
  const queryEligible = query.trim().length >= MIN_QUERY_LENGTH;
  const showSuggestions = open && queryEligible && !loading && !error;
  const showError = open && queryEligible && !loading && error;
  const activeOptionId =
    showSuggestions && activeIndex >= 0 && items[activeIndex]
      ? `${listboxId}-option-${activeIndex}`
      : undefined;
  const popupCls =
    "absolute top-full left-0 right-0 mt-2 z-50 min-w-0 bg-background border border-border rounded-2xl shadow-lg overflow-hidden text-left";

  return (
    <div ref={containerRef} className={mobile ? "relative w-full min-w-0" : "relative min-w-0"}>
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
          id={comboboxId}
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setItems([]);
            setTotal(0);
            setOpen(false);
            setActiveIndex(-1);
            setError(false);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Cari parfum..."
          aria-label="Cari parfum, brand, atau note"
          aria-expanded={showSuggestions}
          aria-controls={showSuggestions ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          aria-describedby={showError ? errorId : undefined}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          role="combobox"
          className={`min-h-11 min-w-0 flex-1 bg-transparent border-none outline-none text-xs text-text-muted placeholder:text-text-muted/60 ${mobile ? "w-full" : "w-28"}`}
        />
        {loading && (
          <span className="w-3 h-3 rounded-full border border-text-muted/40 border-t-primary animate-spin" />
        )}
      </form>

      {showSuggestions && (
        <div className={popupCls}>
          <ul id={listboxId} role="listbox">
            {items.map((item, i) => (
              <li key={item.slug} role="presentation">
                <Button
                  id={`${listboxId}-option-${i}`}
                  role="option"
                  aria-selected={activeIndex === i}
                  tabIndex={-1}
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setActiveIndex(-1);
                    router.push(`/parfum/${item.slug}`);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`w-full min-w-0 justify-start gap-3 rounded-none border-0 px-4 py-3 text-left ${
                    activeIndex === i ? "bg-surface" : ""
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sm bg-surface flex-none border border-border">
                    {item.emoji}
                  </span>
                  <span className="flex flex-col min-w-0 flex-1">
                    <span className="break-words text-left text-sm leading-snug text-heading">{item.name}</span>
                    <span className="break-words text-left text-xs leading-snug text-text-muted">{item.brand}</span>
                  </span>
                  <span className="flex-none whitespace-nowrap text-xs text-text-muted">
                    ★{Number(item.rating).toFixed(1)}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          {items.length === 0 ? (
            <p className="px-5 py-4 text-sm text-text-muted">
              Tidak ada hasil untuk &quot;{query}&quot;.
            </p>
          ) : (
            <div className="border-t border-border">
              <Button
                variant="secondary"
                size="sm"
                type="button"
                className="w-full rounded-none border-0 px-4 py-3 text-xs"
                onClick={() => submit(query)}
              >
                Lihat semua hasil ({total})
              </Button>
            </div>
          )}
        </div>
      )}

      {showError && (
        <p
          id={errorId}
          role="status"
          className={`${popupCls} px-5 py-4 text-sm text-text-muted`}
        >
          Saran pencarian gagal dimuat. Tekan Enter untuk mencari.
        </p>
      )}
    </div>
  );
}
