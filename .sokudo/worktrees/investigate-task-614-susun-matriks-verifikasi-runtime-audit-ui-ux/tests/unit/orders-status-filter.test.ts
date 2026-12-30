import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { getInitialStatusFilter } from "@/app/(storefront)/orders/page";
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/lib/order-status";

const ordersPageSource = readFileSync(
  join(process.cwd(), "src/app/(storefront)/orders/page.tsx"),
  "utf8",
);

describe("orders URL status filter", () => {
  it.each([
    ["PENDING_PAYMENT", "PENDING_PAYMENT"],
    ["PAID", "PAID"],
    ["PROCESSING", "PROCESSING"],
    ["SHIPPED", "SHIPPED"],
    ["COMPLETED", "COMPLETED"],
    ["CANCELLED", "CANCELLED"],
  ])("accepts the exact enum value %s", (value, expected) => {
    expect(getInitialStatusFilter(value)).toBe(expected);
  });

  it.each([null, "", "paid", " PAID ", "Dikemas", "unknown"]) (
    "ignores invalid URL value %s",
    (value) => {
      expect(getInitialStatusFilter(value)).toBe("");
    },
  );
});

describe("orders status filter visual contract", () => {
  it("keeps canonical text labels paired with semantic status icons", () => {
    expect(
      ["Semua", ...ORDER_STATUSES.map((status) => ORDER_STATUS_LABELS[status])],
    ).toEqual([
      "Semua",
      "Menunggu Pembayaran",
      "Dibayar",
      "Diproses",
      "Dikirim",
      "Selesai",
      "Dibatalkan",
    ]);
    expect(ordersPageSource).toContain(
      'const STATUS_FILTERS: StatusFilter[] = ["", ...ORDER_STATUSES];',
    );
    expect(ordersPageSource).toContain('"": ListFilter');
    expect(ordersPageSource).toContain("PENDING_PAYMENT: Clock3");
    expect(ordersPageSource).toContain("PAID: CircleDollarSign");
    expect(ordersPageSource).toContain("PROCESSING: Package,");
    expect(ordersPageSource).toContain("SHIPPED: Truck");
    expect(ordersPageSource).toContain("COMPLETED: CircleCheckBig");
    expect(ordersPageSource).toContain("CANCELLED: CircleX");
  });

  it("keeps filter icons decorative so button names come from visible labels", () => {
    expect(ordersPageSource).toMatch(
      /<FilterIcon[\s\S]*?aria-hidden="true"[\s\S]*?\/>[\s\S]*?\{s === "" \? "Semua" : ORDER_STATUS_LABELS\[s\]\}/,
    );
  });

  it("uses PackageOpen for the empty state without changing its copy or CTA", () => {
    expect(ordersPageSource).toMatch(
      /<PackageOpen[\s\S]*?aria-hidden="true"[\s\S]*?\/>/,
    );
    expect(ordersPageSource).toContain('"Belum ada pesanan."');
    expect(ordersPageSource).toContain('<Link href="/parfum">Mulai Belanja</Link>');
  });

  it("keeps the seven filters wrappable inside mobile page gutters", () => {
    expect(ordersPageSource).toContain(
      'className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto"',
    );
    expect(ordersPageSource).toContain(
      'className="flex flex-wrap items-stretch gap-2 mb-8"',
    );
    expect(ordersPageSource).toContain(
      'className="max-w-full gap-1.5 px-3 py-2 text-left text-xs whitespace-normal"',
    );
  });

  it("stacks order cards and gives their actions clear mobile targets", () => {
    expect(ordersPageSource).toContain(
      'className="bg-background border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"',
    );
    expect(ordersPageSource).toContain(
      'className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1"',
    );
    expect(ordersPageSource).toContain(
      'className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:shrink-0"',
    );
    expect(ordersPageSource).toContain(
      'className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-muted hover:text-primary transition-colors"',
    );
  });

  it("lets pagination reflow while preserving its controls and metadata", () => {
    expect(ordersPageSource).toContain(
      'className="flex flex-wrap items-center gap-3 mt-8 sm:justify-between"',
    );
    expect(ordersPageSource).toContain(
      'className="order-first w-full text-center text-xs text-text-muted sm:order-none sm:w-auto"',
    );
    expect(ordersPageSource).toContain("disabled={page <= 1}");
    expect(ordersPageSource).toContain("disabled={page >= totalPages}");
    expect(ordersPageSource).toContain(
      "Halaman {meta?.page} dari {totalPages} ({meta?.total} pesanan)",
    );
  });
});
