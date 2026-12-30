import crypto from "crypto";
import { createLogger } from "@/lib/logger";
import {
  getAppUrl,
  getMidtransClientKey,
  getMidtransServerKey,
  isMidtransSandbox,
} from "@/lib/env";

const logger = createLogger("midtrans-service");


export type MidtransCreateResponse = {
  token: string;
  redirect_url: string;
};

export type MidtransStatusResponse = {
  transaction_status: string;
  order_id: string;
  gross_amount: string;
  payment_type: string | null;
  transaction_time: string;
  transaction_id: string;
  status_code: string;
  fraud_status: string;
};

export class MidtransConfigError extends Error {
  constructor() {
    super("MIDTRANS_SERVER_KEY belum di-set.");
    this.name = "MidtransConfigError";
  }
}

function getServerKey(): string {
  const key = getMidtransServerKey();
  if (!key) {
    logger.warn("MIDTRANS_SERVER_KEY belum di-set — Midtrans service tidak aktif.");
    throw new MidtransConfigError();
  }
  return key;
}

export function isMidtransConfigured(): boolean {
  const key = getMidtransServerKey();
  return typeof key === "string" && key.trim().length > 0;
}

export function getBaseUrl(): string {
  return isMidtransSandbox()
    ? "https://api.sandbox.midtrans.com"
    : "https://api.midtrans.com";
}

export function getSnapBaseUrl(): string {
  return isMidtransSandbox()
    ? "https://app.sandbox.midtrans.com"
    : "https://app.midtrans.com";
}

export function getClientKey(): string | undefined {
  return getMidtransClientKey();
}

export function isSandbox(): boolean {
  return isMidtransSandbox();
}

export function getSnapRedirectUrl(token: string): string {
  const host = isMidtransSandbox()
    ? "app.sandbox.midtrans.com"
    : "app.midtrans.com";
  return `https://${host}/snap/v4/redirection/${token}`;
}

export type SnapOrderItem = {
  id: string;
  parfumId: string | null;
  parfumName: string;
  priceAtOrder: number;
  quantity: number;
};

export type SnapOrderLike = {
  items: SnapOrderItem[];
  shippingCost: number | null | undefined;
  courier?: string | null;
  service?: string | null;
};

export function buildSnapItems(order: SnapOrderLike): Array<{
  id: string;
  name: string;
  price: number;
  quantity: number;
}> {
  const items = order.items.map((item) => ({
    id: item.parfumId ?? item.id,
    name: item.parfumName,
    price: item.priceAtOrder,
    quantity: item.quantity,
  }));
  const cost = order.shippingCost;
  if (typeof cost === "number" && cost > 0) {
    const parts = ["Ongkos Kirim", order.courier, order.service].filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    );
    const rawName = parts.join(" ").trim() || "Ongkos Kirim";
    const name = rawName.length > 50 ? rawName.slice(0, 50) : rawName;
    items.push({ id: "SHIPPING", name, price: cost, quantity: 1 });
  }
  return items;
}

export async function createSnapToken(
  orderId: string,
  grossAmount: number,
  items: Array<{ id: string; name: string; price: number; quantity: number }>,
  customerDetails: { first_name: string; email: string; phone: string },
  finishUrl?: string
): Promise<MidtransCreateResponse> {
  const finish = finishUrl ?? `${getAppUrl()}/admin/kasir`;
  const itemSum = items.reduce((s, it) => s + it.price * it.quantity, 0);
  if (itemSum !== grossAmount) {
    logger.error("createSnapToken guard: Σ item_details != gross_amount — no-mutate", {
      orderId,
      grossAmount,
      itemSum,
      itemCount: items.length,
    });
    throw new Error(
      `createSnapToken: Σ item_details (${itemSum}) != gross_amount (${grossAmount})`
    );
  }

  const body = {
    transaction_details: {
      order_id: orderId,
      gross_amount: grossAmount,
    },
    item_details: items,
    customer_details: customerDetails,
    callbacks: {
      finish: finish,
      error: finish,
    },
  };

  const auth = Buffer.from(
    `${getServerKey()}:`
  ).toString("base64");

  const res = await fetch(`${getSnapBaseUrl()}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Midtrans create transaction gagal: ${res.status} ${text}`);
  }

  const data = (await res.json()) as unknown;
  const token = (data as { token?: unknown })?.token;
  const redirectUrl = (data as { redirect_url?: unknown })?.redirect_url;
  if (typeof token !== "string" || typeof redirectUrl !== "string") {
    throw new Error("Midtrans Snap response tidak valid: token/redirect_url hilang");
  }
  return { token, redirect_url: redirectUrl };
}

export async function getTransactionStatus(
  orderId: string
): Promise<MidtransStatusResponse> {
  const auth = Buffer.from(
    `${getServerKey()}:`
  ).toString("base64");

  const res = await fetch(`${getBaseUrl()}/v2/${encodeURIComponent(orderId)}/status`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Midtrans status check gagal: ${res.status}`);
  }

  return res.json();
}

const HEX_128_RE = /^[0-9a-f]{128}$/i;

export const dummy64: Buffer = Buffer.alloc(64, 0);

export function tryHexTo64(hex: string): Buffer | null {
  if (typeof hex !== "string" || !HEX_128_RE.test(hex)) return null;
  return Buffer.from(hex, "hex");
}

function sha512HexTo64(hex: string): Buffer {
  return Buffer.from(hex, "hex");
}

export function verifySignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string
): boolean {
  const serverKey = getServerKey();
  const expectedHex = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
  const sigBuf = tryHexTo64(signatureKey) ?? dummy64;
  const expBuf = sha512HexTo64(expectedHex);
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function mapMidtransStatusToOrderStatus(
  midtransStatus: string,
  fraudStatus?: string,
): "PAID" | "PENDING_PAYMENT" | "CANCELLED" {
  switch (midtransStatus) {
    case "capture":
      return fraudStatus === "accept" ? "PAID" : "PENDING_PAYMENT";
    case "settlement":
      return "PAID";
    case "pending":
    case "challenge":
      return "PENDING_PAYMENT";
    case "deny":
    case "expire":
    case "cancel":
      return "CANCELLED";
    default:
      return "PENDING_PAYMENT";
  }
}


