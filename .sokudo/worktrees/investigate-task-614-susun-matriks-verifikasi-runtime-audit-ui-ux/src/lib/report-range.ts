import { z } from "zod";

export const REPORT_MAX_DAYS = 31;
export const REPORT_CHANNELS = ["ONLINE", "POS"] as const;
export const REPORT_PAYMENT_METHODS = ["cash", "midtrans", "qris", "bank_transfer"] as const;

export type ReportChannel = (typeof REPORT_CHANNELS)[number];
export type ReportPaymentMethod = (typeof REPORT_PAYMENT_METHODS)[number];

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

const dateStringSchema = z
  .string({ error: "Tanggal wajib diisi." })
  .regex(DATE_PATTERN, "Tanggal harus berformat YYYY-MM-DD.")
  .refine((value) => jakartaDayStart(value) !== null, "Tanggal kalender tidak valid.");

export const reportQuerySchema = z.object({
  from: dateStringSchema.optional(),
  to: dateStringSchema.optional(),
  channel: z.enum(["ONLINE", "POS", "semua"]).optional().default("semua"),
  paymentMethod: z
    .enum(["cash", "midtrans", "qris", "bank_transfer", "semua"])
    .optional()
    .default("semua"),
});

export type ReportQuery = z.input<typeof reportQuerySchema>;

export type ReportRange = {
  from: string;
  to: string;
  fromDate: Date;
  toExclusive: Date;
  channel?: ReportChannel;
  paymentMethod?: ReportPaymentMethod;
};

export type ReportRangeParseResult =
  | { ok: true; value: ReportRange }
  | { ok: false; error: string };

function firstParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] : undefined;
}

function parseCalendarParts(value: string): [number, number, number] | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1) return null;
  return [year, month, day];
}

export function jakartaDayStart(value: string): Date | null {
  const parts = parseCalendarParts(value);
  if (!parts) return null;
  const [year, month, day] = parts;
  const utc = new Date(0);
  utc.setUTCFullYear(year, month - 1, day);
  utc.setUTCHours(0, 0, 0, 0);
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return new Date(utc.getTime() - JAKARTA_OFFSET_MS);
}

export function jakartaDayEndExclusive(value: string): Date | null {
  const start = jakartaDayStart(value);
  return start ? new Date(start.getTime() + 24 * 60 * 60 * 1000) : null;
}

function calendarDateFromParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function shiftCalendarDate(value: string, days: number): string {
  const parts = parseCalendarParts(value);
  if (!parts) throw new Error("Tanggal kalender tidak valid.");
  const [year, month, day] = parts;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day + days);
  date.setUTCHours(0, 0, 0, 0);
  return calendarDateFromParts(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function formatJakartaDate(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getDefaultReportRange(now = new Date()): Pick<ReportRange, "from" | "to"> {
  const to = formatJakartaDate(now);
  return { from: shiftCalendarDate(to, -6), to };
}

export function parseReportRange(
  raw: Record<string, string | string[] | undefined> | URLSearchParams,
  now = new Date(),
): ReportRangeParseResult {
  const get = (key: string) =>
    raw instanceof URLSearchParams ? raw.get(key) ?? undefined : firstParam(raw[key]);
  const defaults = getDefaultReportRange(now);
  const from = get("from") || defaults.from;
  const to = get("to") || defaults.to;
  const parsed = reportQuerySchema.safeParse({
    from,
    to,
    channel: get("channel") || "semua",
    paymentMethod: get("paymentMethod") || "semua",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Filter laporan tidak valid." };
  }

  if (parsed.data.from && parsed.data.to && parsed.data.from > parsed.data.to) {
    return { ok: false, error: "Tanggal mulai tidak boleh setelah tanggal akhir." };
  }

  const resolvedFrom = parsed.data.from ?? defaults.from;
  const resolvedTo = parsed.data.to ?? defaults.to;
  const fromDate = jakartaDayStart(resolvedFrom);
  const toExclusive = jakartaDayEndExclusive(resolvedTo);
  if (!fromDate || !toExclusive) {
    return { ok: false, error: "Rentang tanggal tidak valid." };
  }

  const days = Math.round((toExclusive.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000));
  if (days > REPORT_MAX_DAYS) {
    return { ok: false, error: `Rentang laporan maksimal ${REPORT_MAX_DAYS} hari.` };
  }

  return {
    ok: true,
    value: {
      from: resolvedFrom,
      to: resolvedTo,
      fromDate,
      toExclusive,
      channel: parsed.data.channel === "semua" ? undefined : parsed.data.channel,
      paymentMethod: parsed.data.paymentMethod === "semua" ? undefined : parsed.data.paymentMethod,
    },
  };
}
