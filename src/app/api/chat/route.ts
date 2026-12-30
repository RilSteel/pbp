import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sameOriginGuard } from "@/lib/csrf";
import { incrementIp, rateLimitByIp } from "@/lib/rate-limit";
import { parseBody } from "@/lib/validation";
import { createLogger } from "@/lib/logger";

const logger = createLogger("api/chat");

const RAG_BASE_URL =
  process.env.RAG_BASE_URL ?? "https://fragrance-chatbot.fastapicloud.dev";
const RAG_CHAT_PATH = "/api/v1/chatbot";
const RAG_TIMEOUT_MS = 15_000;

const SEND_HISTORY = false;

const UNANSWERABLE_MARKERS = [
  "Maaf, saya tidak menemukan informasi yang relevan",
  "Maaf, saya belum menemukan jawaban",
];
const UNANSWERABLE_TEXT =
  "Maaf, saya belum menemukan jawaban untuk itu. Silakan hubungi layanan pelanggan kami lewat halaman Kontak.";

// History diteruskan apa adanya dari server, jadi cukup dicek bentuk dasarnya.
const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(500),
  history: z.array(z.record(z.string(), z.unknown())).max(100).default([]),
});

type RagHistoryItem = Record<string, unknown>;
type ChatResult = {
  status: "answered" | "unanswerable";
  text: string;
  history: RagHistoryItem[];
};

function isUnanswerable(answer: string) {
  return UNANSWERABLE_MARKERS.some((m) => answer.startsWith(m));
}

// Mengembalikan null kalau gagal. Pemanggil wajib menangani null.
async function askRag(
  question: string,
  history: RagHistoryItem[],
): Promise<ChatResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RAG_TIMEOUT_MS);
  try {
    const res = await fetch(`${RAG_BASE_URL}${RAG_CHAT_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        history: SEND_HISTORY ? history : [],
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      logger.warn("RAG mengembalikan status non-OK", { status: res.status });
      return null;
    }
    const data = (await res.json()) as { answer?: unknown; history?: unknown };
    if (typeof data.answer !== "string") {
      logger.warn("RAG tidak mengirim field answer");
      return null;
    }
    const updatedHistory = Array.isArray(data.history)
      ? (data.history as RagHistoryItem[])
      : [];
    const status = isUnanswerable(data.answer) ? "unanswerable" : "answered";
    const text = status === "unanswerable" ? UNANSWERABLE_TEXT : data.answer;
    return { status, text, history: updatedHistory };
  } catch (err) {
    logger.warn("RAG gagal dihubungi", { error: String(err) });
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: NextRequest) {
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (await rateLimitByIp(request, "chat")) {
    return NextResponse.json(
      {
        status: "unavailable",
        text: "Terlalu banyak pertanyaan dalam waktu singkat. Coba lagi sebentar lagi.",
      },
      { status: 429 },
    );
  }

  const parsed = await parseBody(request, chatRequestSchema);
  if (!parsed.ok) return parsed.response;

  logger.info("chat request diterima", {
    historyLength: parsed.data.history.length,
  });

  const rag = await askRag(parsed.data.message, parsed.data.history);
  if (!rag) {
    return NextResponse.json(
      {
        status: "unavailable",
        text: "Maaf, chatbot sedang tidak tersedia. Silakan coba lagi nanti atau hubungi kami lewat halaman Kontak.",
      },
      { status: 503 },
    );
  }

  let limited = false;
  try {
    limited = await rateLimitByIp(request, "chat");
    if (!limited) await incrementIp(request, "chat");
  } catch (error) {
    // fail-open: chat tetap jalan kalau store rate limit down
    logger.warn("rate limit store tidak tersedia, lanjut tanpa limit", {
      error: String(error),
    });
  }
  if (limited) {
    return NextResponse.json(
      {
        status: "unavailable",
        text: "Terlalu banyak pertanyaan dalam waktu singkat. Coba lagi sebentar lagi.",
      },
      { status: 429 },
    );
  }

  return NextResponse.json(rag);
}
