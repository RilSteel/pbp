import type { SalesReport, SalesReportRow } from "@/lib/sales-report-service";

const CSV_HEADERS = ["Tanggal Pembayaran", "ID Pesanan", "Kanal", "Metode Pembayaran", "Jumlah Item", "Total"];

function protectSpreadsheetFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function escapeCsvCell(value: string | number): string {
  const text = protectSpreadsheetFormula(String(value));
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function paymentLabel(value: string | null): string {
  return {
    cash: "Tunai",
    midtrans: "Midtrans",
    qris: "QRIS",
    bank_transfer: "Transfer bank",
  }[value ?? ""] ?? "Tidak tercatat";
}

function rowToCsv(row: SalesReportRow): string {
  return [
    row.date,
    row.orderId,
    row.channel === "ONLINE" ? "Online" : "POS",
    paymentLabel(row.paymentMethod),
    row.itemCount,
    row.total,
  ].map(escapeCsvCell).join(",");
}

export function buildSalesReportCsv(report: Pick<SalesReport, "rows">): string {
  return `\uFEFF${[CSV_HEADERS.map(escapeCsvCell).join(","), ...report.rows.map(rowToCsv)].join("\r\n")}\r\n`;
}
