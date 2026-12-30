"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, RotateCw, Send, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { ChatReply, requestChatReply } from "./chat-service";

type Message = {
  id: number;
  role: "user" | "bot";
  text: string;
  status?: ChatReply["status"];
};

const MAX_LENGTH = 500;
const QUICK_REPLIES = [
  "Cara bayar",
  "Ongkir dan pengiriman",
  "Kebijakan retur",
  "Lacak pesanan",
];
const GREETING: Message = {
  id: 0,
  role: "bot",
  text: "Halo! Saya asisten Fragrance de la Vie. Saya bisa bantu soal produk, pesanan, pembayaran, dan kebijakan toko.",
};
const NEEDS_HUMAN: ChatReply["status"][] = [
  "unanswerable",
  "unavailable",
  "error",
];
const FOCUSABLE =
  "button:not([disabled]), textarea, input:not([disabled]), a[href]";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);

  const nextId = useRef(1);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const pathname = usePathname();
  const onBuyPage = pathname.startsWith("/parfum/");

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, pending]);

  function closePanel() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || pending) return;

    const userMessage: Message = { id: nextId.current++, role: "user", text };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLastQuestion(null);
    setPending(true);

    try {
      const reply = await requestChatReply(text);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "bot",
          text: reply.text,
          status: reply.status,
        },
      ]);
      setLiveText("Asisten sudah membalas.");
    } catch {
      setLastQuestion(text);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "bot",
          text: "Asisten belum bisa dipakai saat ini. Coba lagi, atau hubungi kami di halaman Kontak.",
          status: "error",
        },
      ]);
      setLiveText("Asisten belum bisa dipakai saat ini.");
    } finally {
      setPending(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    send(input);
  }

  const showQuickReplies = messages.length === 1 && !pending;
  const counterVisible = input.length > MAX_LENGTH - 100;

  return (
    <>
      <Button
        ref={launcherRef}
        variant="primary"
        aria-label="Buka asisten chat"
        aria-expanded={open}
        aria-controls={titleId}
        onClick={() => setOpen(true)}
        className={`fixed right-4 z-40 h-14 w-14 rounded-full p-0 shadow-lg ${onBuyPage ? "bottom-[calc(var(--bottom-chrome-offset,0px)+5.5rem)]" : "bottom-[calc(var(--bottom-chrome-offset,0px)+1rem)]"} md:bottom-6 md:right-6 ${
          open ? "invisible" : ""
        }`}
      >
        <MessageCircle size={22} aria-hidden="true" />
      </Button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex flex-col bg-background md:inset-auto md:bottom-6 md:right-6 md:h-[560px] md:w-[380px] md:rounded-2xl md:border md:border-border md:shadow-xl"
        >
          <header className="flex min-h-14 items-center justify-between border-b border-border px-4">
            <h2
              id={titleId}
              className="font-cormorant text-xl font-light text-heading"
            >
              Asisten FV
            </h2>
            <Button
              variant="secondary"
              size="sm"
              aria-label="Tutup chat"
              onClick={closePanel}
              className="h-11 w-11 p-0"
            >
              <X size={18} aria-hidden="true" />
            </Button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <p
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-button-bg text-button-text"
                      : "border border-border bg-surface text-heading"
                  }`}
                >
                  {m.role === "user" ? (
                    <span className="sr-only">Kamu: </span>
                  ) : null}
                  {m.text}
                </p>

                {m.role === "bot" &&
                  m.status &&
                  NEEDS_HUMAN.includes(m.status) && (
                    <Link
                      href="/kontak"
                      className="mt-2 inline-flex min-h-11 items-center text-xs font-medium text-primary underline underline-offset-4"
                    >
                      Hubungi layanan pelanggan
                    </Link>
                  )}
              </div>
            ))}

            {showQuickReplies && (
              <div
                className="flex flex-wrap gap-2 pt-2"
                role="group"
                aria-label="Pertanyaan umum"
              >
                {QUICK_REPLIES.map((q) => (
                  <Button
                    key={q}
                    variant="secondary"
                    size="sm"
                    className="min-h-11 rounded-full px-4"
                    onClick={() => send(q)}
                  >
                    {q}
                  </Button>
                ))}
              </div>
            )}

            {pending && (
              <div
                role="status"
                className="flex items-center gap-1.5 px-1 text-xs text-text-muted"
              >
                <span className="sr-only">Asisten sedang mengetik</span>
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse motion-reduce:animate-none [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse motion-reduce:animate-none [animation-delay:300ms]" />
              </div>
            )}

            {lastQuestion && !pending && (
              <Button
                variant="secondary"
                size="sm"
                className="min-h-11"
                onClick={() => send(lastQuestion)}
              >
                <RotateCw size={14} aria-hidden="true" /> Coba lagi
              </Button>
            )}

            <div ref={endRef} />
          </div>

          <div aria-live="polite" className="sr-only">
            {liveText}
          </div>

          <footer className="border-t border-border px-4 pt-3 pb-4">
            <p className="mb-2 text-[0.7rem] leading-relaxed text-text-muted">
              Jawaban asisten bersifat informasi umum. Untuk pesanan tertentu,
              hubungi kami di halaman Kontak.
            </p>
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <label htmlFor={`${titleId}-input`} className="sr-only">
                Tulis pertanyaan
              </label>
              <input
                ref={inputRef}
                id={`${titleId}-input`}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_LENGTH))}
                maxLength={MAX_LENGTH}
                placeholder="Tulis pertanyaanmu"
                autoComplete="off"
                className="min-h-11 flex-1 rounded-full border border-border bg-background px-4 text-sm text-heading placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={pending || !input.trim()}
                aria-label="Kirim pertanyaan"
                className="h-11 w-11 shrink-0 p-0"
              >
                <Send size={16} aria-hidden="true" />
              </Button>
            </form>
            {counterVisible && (
              <p className="mt-1 text-right text-[0.7rem] text-text-muted">
                {input.length}/{MAX_LENGTH}
              </p>
            )}
          </footer>
        </div>
      )}
    </>
  );
}
