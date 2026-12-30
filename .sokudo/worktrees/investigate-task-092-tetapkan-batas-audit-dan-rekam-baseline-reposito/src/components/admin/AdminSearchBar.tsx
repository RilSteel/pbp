"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";

const DEBOUNCE_MS = 400;

type Props = {
  placeholder?: string;
  children?: React.ReactNode;
};

export default function AdminSearchBar({ placeholder = "Cari...", children }: Props) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [lastUrlQ, setLastUrlQ] = useState(searchParams.get("q") ?? "");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const urlQ = searchParams.get("q") ?? "";
  if (lastUrlQ !== urlQ) {
    setLastUrlQ(urlQ);
    setQ(urlQ);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function navigate(nextQ: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextQ) params.set("q", nextQ);
    else params.delete("q");
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  function handleChange(value: string) {
    setQ(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => navigate(value), DEBOUNCE_MS);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);
    navigate(q);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3 mb-6">
      <input
        name="q"
        value={q}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary w-full sm:w-48"
      />
      {children}
      {searchParams.toString() && (
        <button
          type="button"
          onClick={() => router.push(pathname)}
          className="text-xs text-text-muted hover:text-primary ml-auto px-3 py-2 min-h-[44px] flex items-center"
        >
          Reset filter
        </button>
      )}
    </form>
  );
}

type FilterSelectProps = {
  name: string;
  options: { value: string; label: string }[];
  placeholder?: string;
};

export function AdminFilterSelect({ name, options, placeholder = "Semua" }: FilterSelectProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    if (e.target.value) params.set(name, e.target.value);
    else params.delete(name);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <select
      value={searchParams.get(name) ?? ""}
      onChange={handleChange}
      className="border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
