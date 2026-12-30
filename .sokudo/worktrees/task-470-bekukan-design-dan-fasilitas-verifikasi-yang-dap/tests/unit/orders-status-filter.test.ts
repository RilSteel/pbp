import { describe, expect, it } from "vitest";

import { getInitialStatusFilter } from "@/app/(storefront)/orders/page";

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
