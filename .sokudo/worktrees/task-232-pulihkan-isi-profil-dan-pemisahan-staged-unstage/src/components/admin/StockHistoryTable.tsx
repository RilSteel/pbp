import Link from "next/link";

export type HistoryItem = {
  id: string;
  seq: number;
  type: string;
  delta: number;
  stockAfter: number;
  reason: string;
  createdAt: Date;
  oleh: string;
};

type Props = {
  parfumId: string;
  items: HistoryItem[];
  page: number;
  totalPages: number;
  total: number;
};

const TYPE_LABELS: Record<string, string> = {
  SALE: "Penjualan",
  CANCEL_RESTORE: "Pembatalan (stok kembali)",
  EXPIRE_RESTORE: "Kedaluwarsa (stok kembali)",
  ADJUSTMENT: "Penyesuaian",
  OPENING_BALANCE: "Saldo awal",
  PO_RECEIPT: "Penerimaan PO",
};

function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `${delta}`;
  return "0";
}

export default function StockHistoryTable({
  parfumId,
  items,
  page,
  totalPages,
  total,
}: Props) {
  return (
    <div>
      <div className="border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="border-b border-border text-left text-text-muted">
              <th className="px-4 py-3 font-medium">Waktu</th>
              <th className="px-4 py-3 font-medium">Tipe</th>
              <th className="px-4 py-3 font-medium">Perubahan</th>
              <th className="px-4 py-3 font-medium">Stok akhir</th>
              <th className="px-4 py-3 font-medium">Alasan</th>
              <th className="px-4 py-3 font-medium">Oleh</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 text-text-muted whitespace-nowrap">
                  {new Date(m.createdAt).toLocaleString("id-ID", {
                    timeZone: "Asia/Jakarta",
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 text-heading">{TYPE_LABELS[m.type] ?? m.type}</td>
                <td
                  className={`px-4 py-3 font-medium ${
                    m.delta > 0
                      ? "text-success"
                      : m.delta < 0
                        ? "text-danger"
                        : "text-text-muted"
                  }`}
                >
                  {formatDelta(m.delta)}
                </td>
                <td className="px-4 py-3 text-heading">{m.stockAfter}</td>
                <td className="px-4 py-3 text-text-muted max-w-[280px] break-words">
                  {m.reason}
                </td>
                <td className="px-4 py-3 text-text-muted">{m.oleh}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                  Belum ada riwayat stok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-text-muted mt-3">Total {total} perubahan stok.</p>

      {totalPages > 1 && (
        <nav
          className="flex items-center justify-center gap-3 mt-4"
          aria-label="Navigasi riwayat stok"
        >
          {page > 1 ? (
            <Link
              href={`/admin/parfum/${parfumId}?riwayat=${page - 1}`}
              className="px-4 py-2 text-sm rounded-full border border-border text-text-muted hover:border-primary hover:text-primary transition-colors"
            >
              Sebelumnya
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="px-4 py-2 text-sm rounded-full border border-border text-text-muted opacity-40"
            >
              Sebelumnya
            </span>
          )}
          <span className="text-xs text-text-muted">
            Halaman {page} dari {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={`/admin/parfum/${parfumId}?riwayat=${page + 1}`}
              className="px-4 py-2 text-sm rounded-full border border-border text-text-muted hover:border-primary hover:text-primary transition-colors"
            >
              Berikutnya
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="px-4 py-2 text-sm rounded-full border border-border text-text-muted opacity-40"
            >
              Berikutnya
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
