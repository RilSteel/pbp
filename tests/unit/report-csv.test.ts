import { describe, expect, it } from "vitest";
import { buildSalesReportCsv } from "@/lib/report-csv";

describe("sales report CSV", () => {
  it("includes UTF-8 BOM, stable headers, CRLF rows, labels, and formula protection", () => {
    const csv = buildSalesReportCsv({
      rows: [
        { orderId: "=unsafe", date: "2026-10-23", channel: "POS", paymentMethod: "qris", itemCount: 2, total: 125000 },
        { orderId: "order,quoted", date: "2026-10-23", channel: "ONLINE", paymentMethod: null, itemCount: 1, total: 50000 },
        { orderId: "+plus", date: "2026-10-23", channel: "ONLINE", paymentMethod: "cash", itemCount: 1, total: 1 },
        { orderId: "-minus", date: "2026-10-23", channel: "ONLINE", paymentMethod: "cash", itemCount: 1, total: 1 },
        { orderId: "@at", date: "2026-10-23", channel: "ONLINE", paymentMethod: "cash", itemCount: 1, total: 1 },
        { orderId: "\t tab", date: "2026-10-23", channel: "ONLINE", paymentMethod: "cash", itemCount: 1, total: 1 },
        { orderId: "\r carriage-return", date: "2026-10-23", channel: "ONLINE", paymentMethod: "cash", itemCount: 1, total: 1 },
      ],
    });

    expect(csv.startsWith("\uFEFFTanggal Pembayaran,ID Pesanan,Kanal,Metode Pembayaran,Jumlah Item,Total\r\n")).toBe(true);
    expect(csv).toContain("2026-10-23,'=unsafe,POS,QRIS,2,125000");
    expect(csv).toContain('2026-10-23,"order,quoted",Online,Tidak tercatat,1,50000');
    expect(csv).toContain("2026-10-23,'+plus,Online,Tunai,1,1");
    expect(csv).toContain("2026-10-23,'-minus,Online,Tunai,1,1");
    expect(csv).toContain("2026-10-23,'@at,Online,Tunai,1,1");
    expect(csv).toContain("2026-10-23,'\t tab,Online,Tunai,1,1");
    expect(csv).toContain("2026-10-23,\"'\r carriage-return\",Online,Tunai,1,1");
    expect(csv.endsWith("\r\n")).toBe(true);
  });
});
