import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { receiveStock } from "@/lib/stock-service";
import { assertLedgerInvariant, resetDb, seedProduct, unique } from "../helpers/db";

describe("stock receipt", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("increments stock and records a linked PO_RECEIPT movement", async () => {
    const { user, parfum } = await seedProduct({ stock: 4, quantity: 0 });
    const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        poNumber: "PO-20261005-0001",
        supplierId: supplier.id,
        createdBy: user.id,
        items: {
          create: {
            parfumId: parfum.id,
            parfumName: parfum.name,
            qtyOrdered: 5,
            unitCost: 70000,
          },
        },
      },
      include: { items: true },
    });
    const receipt = await prisma.goodsReceipt.create({
      data: {
        purchaseOrderId: purchaseOrder.id,
        requestId: unique("receipt"),
        createdBy: user.id,
      },
    });

    await prisma.$transaction((tx) =>
      receiveStock(tx, parfum.id, 3, purchaseOrder.poNumber, receipt.id, user.id)
    );

    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 7 });
    expect(await prisma.stockMovement.findMany({ where: { goodsReceiptId: receipt.id } })).toMatchObject([
      {
        parfumId: parfum.id,
        parfumName: parfum.name,
        delta: 3,
        stockAfter: 7,
        type: "PO_RECEIPT",
        reason: `Penerimaan PO ${purchaseOrder.poNumber}`,
        createdBy: user.id,
      },
    ]);
    expect(purchaseOrder.items).toHaveLength(1);
    await assertLedgerInvariant(parfum.id);
  });
});
