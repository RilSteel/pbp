export interface PosPaymentResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type PosPaymentFetcher = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<PosPaymentResponse>;

export interface PosOrderInput {
  recipientName: string;
  recipientPhone?: string;
}

export interface PosPaymentResult {
  orderId: string;
  redirectUrl: string;
}

export class PosSnapTokenError extends Error {
  orderId: string;
  constructor(message: string, orderId: string) {
    super(message);
    this.name = "PosSnapTokenError";
    this.orderId = orderId;
  }
}

function errorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error?: unknown }).error;
    if (typeof err === "string" && err) return err;
  }
  return fallback;
}

export async function createPosMidtransOrder(
  fetcher: PosPaymentFetcher,
  input: PosOrderInput,
  idempotencyKey: string,
): Promise<{ orderId: string }> {
  const res = await fetcher("/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      channel: "POS",
      paymentMethod: "midtrans",
      recipientName: input.recipientName,
      recipientPhone: input.recipientPhone,
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Gagal membuat pesanan."));
  }
  const orderId = (data as { id?: unknown } | null)?.id;
  if (typeof orderId !== "string" || !orderId) {
    throw new Error("Respons order tidak valid.");
  }
  return { orderId };
}

export async function requestPosSnapToken(
  fetcher: PosPaymentFetcher,
  orderId: string,
): Promise<PosPaymentResult> {
  const res = await fetcher("/api/payment/midtrans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new PosSnapTokenError(
      errorMessage(data, "Gagal membuat pembayaran Midtrans."),
      orderId,
    );
  }
  const redirectUrl = (data as { redirectUrl?: unknown } | null)?.redirectUrl;
  if (typeof redirectUrl !== "string" || !redirectUrl) {
    throw new PosSnapTokenError("Respons pembayaran tidak valid.", orderId);
  }
  return { orderId, redirectUrl };
}

export const POS_POLL_INTERVAL_MS = 5000;
export const POS_POLL_MAX_ATTEMPTS = 24;

export type PosPollAction = "paid" | "cancelled" | "timeout" | "keep";

export function decidePosPoll(
  status: string | null,
  attempts: number,
): PosPollAction {
  if (status === "PAID") return "paid";
  if (status === "CANCELLED") return "cancelled";
  if (attempts >= POS_POLL_MAX_ATTEMPTS) return "timeout";
  return "keep";
}

export async function markPosOrderPaid(
  fetcher: PosPaymentFetcher,
  orderId: string,
): Promise<{ status: string }> {
  const res = await fetcher(
    `/api/admin/orders/${encodeURIComponent(orderId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID" }),
    },
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Gagal menandai lunas."));
  }
  const status = (data as { status?: unknown } | null)?.status;
  if (typeof status !== "string" || !status) {
    throw new Error("Respons tandai lunas tidak valid.");
  }
  return { status };
}

export async function startPosMidtransPayment(
  fetcher: PosPaymentFetcher,
  input: PosOrderInput,
  idempotencyKey: string,
  existingOrderId?: string | null,
): Promise<PosPaymentResult> {
  const orderId =
    existingOrderId ?? (await createPosMidtransOrder(fetcher, input, idempotencyKey)).orderId;
  return requestPosSnapToken(fetcher, orderId);
}
