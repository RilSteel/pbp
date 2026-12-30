import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ParfumForm from "@/components/admin/ParfumForm";
import ParfumNotesAccordsManager from "@/components/admin/ParfumNotesAccordsManager";
import StockAdjustForm from "@/components/admin/StockAdjustForm";
import StockHistoryTable from "@/components/admin/StockHistoryTable";

const HISTORY_PAGE_SIZE = 20;

export default async function EditParfumPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ riwayat?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  const [parfum, brands, allNotes, allAccordTags, currentNotes, currentAccords] =
    await Promise.all([
      prisma.parfum.findUnique({ where: { id } }),
      prisma.brand.findMany({ orderBy: { name: "asc" } }),
      prisma.note.findMany({ orderBy: { category: "asc" } }),
      prisma.accordTag.findMany({ orderBy: { name: "asc" } }),
      prisma.parfumNote.findMany({
        where: { parfumId: id },
        include: { note: { select: { id: true, label: true, emoji: true } } },
      }),
      prisma.parfumAccord.findMany({
        where: { parfumId: id },
        include: { tag: { select: { id: true, name: true } } },
        orderBy: { order: "asc" },
      }),
    ]);

  if (!parfum) notFound();

  const totalMovements = await prisma.stockMovement.count({
    where: { parfumId: id },
  });
  const totalPages = Math.max(1, Math.ceil(totalMovements / HISTORY_PAGE_SIZE));
  const rawPage = Math.floor(Number(sp?.riwayat) || 1);
  const historyPage = Math.min(Math.max(1, rawPage), totalPages);
  const movements = await prisma.stockMovement.findMany({
    where: { parfumId: id },
    orderBy: { seq: "desc" },
    skip: (historyPage - 1) * HISTORY_PAGE_SIZE,
    take: HISTORY_PAGE_SIZE,
  });
  const createdIds = [
    ...new Set(
      movements
        .map((m) => m.createdBy)
        .filter((v): v is string => !!v && v !== "system" && v !== "midtrans")
    ),
  ];
  const users = createdIds.length
    ? await prisma.user.findMany({
        where: { id: { in: createdIds } },
        select: { id: true, name: true },
      })
    : [];
  const nameById = new Map(users.map((u) => [u.id, u.name]));
  const historyItems = movements.map((m) => ({
    id: m.id,
    seq: m.seq,
    type: m.type,
    delta: m.delta,
    stockAfter: m.stockAfter,
    reason: m.reason,
    createdAt: m.createdAt,
    oleh:
      m.createdBy === null || m.createdBy === undefined
        ? "-"
        : m.createdBy === "system"
          ? "Sistem"
          : m.createdBy === "midtrans"
            ? "Midtrans"
            : (nameById.get(m.createdBy) ?? "Admin (dihapus)"),
  }));

  return (
    <div className="space-y-12">
      <div>
        <h1 className="font-cormorant text-3xl text-heading mb-6">
          Edit — {parfum.name}
        </h1>
        <ParfumForm
          brands={brands}
          initial={{
            id: parfum.id,
            name: parfum.name,
            brandId: parfum.brandId,
            gender: parfum.gender,
            concentration: parfum.concentration ?? "",
            sillage: parfum.sillage ?? "",
            projection: parfum.projection ?? "",
            longevityLabel: parfum.longevityLabel ?? "",
            year: parfum.year,
            description: parfum.description,
            dupeInfo: parfum.dupeInfo ?? "",
            price: parfum.price?.toString() ?? "",
            volume: parfum.volume?.toString() ?? "",
            weightGram: parfum.weightGram?.toString() ?? "1000",
            stock: parfum.stock.toString(),
            imageUrl: parfum.imageUrl,
          }}
        />
      </div>

      <hr className="border-border" />

      <ParfumNotesAccordsManager
        parfumId={parfum.id}
        allNotes={allNotes}
        allAccordTags={allAccordTags}
        currentNotes={currentNotes}
        currentAccords={currentAccords}
      />

      <hr className="border-border" />

      <section aria-label="Penyesuaian stok">
        <h2 className="font-cormorant text-2xl text-heading mb-4">Penyesuaian stok</h2>
        <StockAdjustForm parfumId={parfum.id} currentStock={parfum.stock} />
      </section>

      <hr className="border-border" />

      <section aria-label="Riwayat stok">
        <h2 className="font-cormorant text-2xl text-heading mb-4">Riwayat stok</h2>
        <StockHistoryTable
          parfumId={parfum.id}
          items={historyItems}
          page={historyPage}
          totalPages={totalPages}
          total={totalMovements}
        />
      </section>
    </div>
  );
}
