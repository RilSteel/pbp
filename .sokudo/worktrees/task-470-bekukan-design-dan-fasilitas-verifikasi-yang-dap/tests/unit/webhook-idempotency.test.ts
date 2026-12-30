import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  isDuplicateNotificationError,
  classifyWebhookTxError,
} from "@/lib/order-service";


const SCHEMA = readFileSync(
  join(process.cwd(), "prisma/schema.prisma"),
  "utf-8",
);

function modelBlock(name: string): string {
  const m = new RegExp(`model ${name} \\{[\\s\\S]*?\\n\\}`, "m").exec(SCHEMA);
  if (!m) throw new Error(`model ${name} tidak ketemu di schema.prisma`);
  return m[0];
}

describe("kunci schema webhook (TASK-030 5.1)", () => {
  it("model PaymentLog ada dengan triple-unique terkunci + index orderId", () => {
    const block = modelBlock("PaymentLog");
    expect(block).toContain(
      "@@unique([orderId, midtransTransactionId, transactionStatus])",
    );
    expect(block).toContain("@@index([orderId])");
    expect(block).toContain("orderId");
    expect(block).toContain("midtransTransactionId");
    expect(block).toContain("transactionStatus");
  });

  it("enum OrderStatus punya 6 values (PENDING_PAYMENT/PAID/PROCESSING/SHIPPED/COMPLETED/CANCELLED)", () => {
    const m = /enum OrderStatus \{[\s\S]*?\n\}/m.exec(SCHEMA);
    expect(m).not.toBeNull();
    const values = (m![0].match(/\b(PENDING_PAYMENT|PAID|PROCESSING|SHIPPED|COMPLETED|CANCELLED)\b/g) ?? []).filter(
      (v) => v !== "OrderStatus",
    );
    expect(new Set(values).size).toBe(6);
  });

  it("tabel idempotencyKeys DILARANG dipakai jalur webhook (tidak ada referensi di order-service/webhook)", () => {
    const orderService = readFileSync(
      join(process.cwd(), "src/lib/order-service.ts"),
      "utf-8",
    );
    const webhookRoute = readFileSync(
      join(process.cwd(), "src/app/api/webhook/midtrans/route.ts"),
      "utf-8",
    );
    for (const src of [orderService, webhookRoute]) {
      expect(src).not.toMatch(/idempotencyKey\b.*webhook|webhook.*idempotencyKey/i);
      expect(src).not.toMatch(/prisma\.idempotencyKey|tx\.idempotencyKey/);
    }
  });
});

function p2002(target: unknown) {
  const err = new Error("Unique constraint failed") as Error & {
    code: string;
    meta: { target: unknown };
  };
  err.code = "P2002";
  err.meta = { target };
  return err;
}

const TRIPLE_KEY =
  "PaymentLog_orderId_midtransTransactionId_transactionStatus_key";

describe("isDuplicateNotificationError — hanya triple-unique PaymentLog → true", () => {
  it("P2002 target nama-constraint triple → true (duplicate, 200 no-mutate)", () => {
    expect(isDuplicateNotificationError(p2002(TRIPLE_KEY))).toBe(true);
  });

  it("P2002 target array 3 field triple (bentuk Prisma field-list) → true", () => {
    expect(
      isDuplicateNotificationError(
        p2002(["orderId", "midtransTransactionId", "transactionStatus"]),
      ),
    ).toBe(true);
  });

  it("P2002 driver-adapter (Prisma 7, tanpa meta.target): fields berkutip → true", () => {
    const err = p2002(undefined);
    (err as unknown as Record<string, unknown>).meta = {
      modelName: "PaymentLog",
      driverAdapterError: {
        name: "DriverAdapterError",
        cause: {
          originalCode: "23505",
          kind: "UniqueConstraintViolation",
          constraint: {
            fields: [
              '"orderId"',
              '"midtransTransactionId"',
              '"transactionStatus"',
            ],
          },
        },
      },
    };
    expect(isDuplicateNotificationError(err)).toBe(true);
  });

  it("P2002 driver-adapter: nama index DB TERPOTONG (…transactionStatu_key) → true", () => {
    const err = p2002(undefined);
    (err as unknown as Record<string, unknown>).meta = {
      modelName: "PaymentLog",
      driverAdapterError: {
        name: "DriverAdapterError",
        cause: {
          originalCode: "23505",
          kind: "UniqueConstraintViolation",
          constraint: {
            index:
              "payment_logs_orderId_midtransTransactionId_transactionStatu_key",
          },
        },
      },
    };
    expect(isDuplicateNotificationError(err)).toBe(true);
  });

  it("P2002 driver-adapter kind BUKAN unique (mis. FK) → false", () => {
    const err = p2002(undefined);
    (err as unknown as Record<string, unknown>).meta = {
      driverAdapterError: {
        cause: {
          originalCode: "23503",
          kind: "ForeignKeyConstraintViolation",
          constraint: { index: "payment_logs_orderId_fkey" },
        },
      },
    };
    expect(isDuplicateNotificationError(err)).toBe(false);
  });

  it("P2002 target tabel LAIN → false (500 + rollback, larang map buta)", () => {
    expect(isDuplicateNotificationError(p2002("users_email_key"))).toBe(false);
    expect(isDuplicateNotificationError(p2002(["email"]))).toBe(false);
    expect(
      isDuplicateNotificationError(p2002("Order_userId_idempotencyKey_key")),
    ).toBe(false);
  });

  it("bukan P2002 (transient/timeout/validasi) → false", () => {
    const timeout = new Error("timed out") as Error & { code: string };
    timeout.code = "P2024";
    expect(isDuplicateNotificationError(timeout)).toBe(false);
    expect(isDuplicateNotificationError(new Error("boom"))).toBe(false);
    expect(isDuplicateNotificationError(null)).toBe(false);
  });
});

describe("classifyWebhookTxError — duplicate vs transient", () => {
  it("P2002 triple → 'duplicate', sisanya → 'transient'", () => {
    expect(classifyWebhookTxError(p2002(TRIPLE_KEY))).toBe("duplicate");
    expect(classifyWebhookTxError(p2002("users_email_key"))).toBe(
      "transient",
    );
    const timeout = new Error("timed out") as Error & { code: string };
    timeout.code = "P2024";
    expect(classifyWebhookTxError(timeout)).toBe("transient");
  });
});
