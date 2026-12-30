export type ChatStatus = "answered" | "unanswerable" | "unavailable" | "error";

export type ChatReply = {
  status: ChatStatus;
  text: string;
};

export type ChatTurn = { role: "user" | "bot"; text: string };

const MAX_HISTORY_ITEMS = 6;

export async function requestChatReply(
  question: string,
  history: ChatTurn[] = [],
): Promise<ChatReply> {
  let res: Response;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: question,
        history: history.slice(-MAX_HISTORY_ITEMS),
      }),
    });
  } catch {
    return { status: "error", text: "Tidak bisa terhubung ke layanan chat." };
  }

  const data = (await res.json().catch(() => null)) as ChatReply | null;

  if (!data) {
    return {
      status: "unavailable",
      text: "Layanan chat tidak tersedia saat ini. Silakan coba lagi nanti.",
    };
  }

  return { status: data.status, text: data.text };
}