import type { CSSProperties } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import Button from "@/components/ui/Button";

export const dynamic = "force-dynamic";

const DAYS = 7;

const DASHBOARD_CSS = `
@keyframes dash-rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes dash-draw {
  from { stroke-dasharray: 1; stroke-dashoffset: 1; }
  to { stroke-dasharray: 1; stroke-dashoffset: 0; }
}
@keyframes dash-grow {
  from { width: 0%; }
  to { width: var(--w); }
}
@keyframes dash-ring {
  from { stroke-dashoffset: var(--c); }
  to { stroke-dashoffset: var(--off); }
}
@keyframes dash-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
.dash-rise {
  opacity: 0;
  animation: dash-rise 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.dash-draw {
  animation: dash-draw 1100ms cubic-bezier(0.65, 0, 0.35, 1) both;
}
.dash-grow {
  animation: dash-grow 900ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.dash-ring {
  animation: dash-ring 1200ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.dash-lift {
  transition: transform 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
}
.dash-lift:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-soft);
}
.dash-live {
  animation: dash-pulse 2.4s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .dash-rise, .dash-draw, .dash-grow, .dash-ring, .dash-live {
    animation: none !important;
    opacity: 1 !important;
  }
  .dash-lift { transition: none; }
  .dash-lift:hover { transform: none; }
}
`;
const REVENUE_STATUSES: OrderStatus[] = ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"];
const TARGET_STOCK_HEALTH = 80;

function rupiah(n: number) {
  return `Rp\u00A0${n.toLocaleString("id-ID")}`;
}

function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// Dipanggil di luar render; `connection()` menandai request ini dinamis.
async function getServerNow(): Promise<number> {
  await connection();
  return Date.now();
}

function lastDays(n: number, now: number) {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) keys.push(dayKey(new Date(now - i * 86400000)));
  return keys;
}

function pct(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

export default async function AdminDashboardPage() {
  const now = await getServerNow();
  const days = lastDays(DAYS, now);
  const since = new Date(now - (DAYS + 1) * 86400000);

  const [orders, reviews, totalParfum, inStock, completed, activeOrders, topGroups] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, total: true, status: true },
    }),
    prisma.review.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.parfum.count(),
    prisma.parfum.count({ where: { stock: { gt: 0 } } }),
    prisma.order.count({ where: { status: "COMPLETED" } }),
    prisma.order.count({ where: { status: { not: "CANCELLED" } } }),
    prisma.orderItem.groupBy({
      by: ["parfumId"],
      where: { parfumId: { not: null }, order: { status: { in: REVENUE_STATUSES } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const orderCount = new Map(days.map((d) => [d, 0]));
  const revenue = new Map(days.map((d) => [d, 0]));
  const reviewCount = new Map(days.map((d) => [d, 0]));
  let weekOrders = 0;
  let weekRevenue = 0;

  for (const o of orders) {
    const k = dayKey(o.createdAt);
    if (!orderCount.has(k)) continue;
    if (o.status !== "CANCELLED") {
      orderCount.set(k, orderCount.get(k)! + 1);
      weekOrders++;
    }
    if (REVENUE_STATUSES.includes(o.status)) {
      revenue.set(k, revenue.get(k)! + o.total);
      weekRevenue += o.total;
    }
  }
  for (const r of reviews) {
    const k = dayKey(r.createdAt);
    if (reviewCount.has(k)) reviewCount.set(k, reviewCount.get(k)! + 1);
  }
  const weekReviews = [...reviewCount.values()].reduce((a, b) => a + b, 0);

  const parfumRows = await prisma.parfum.findMany({
    where: { id: { in: topGroups.map((g) => g.parfumId).filter((x): x is string => !!x) } },
    include: { brand: true },
  });
  const parfumById = new Map(parfumRows.map((p) => [p.id, p]));
  const top = topGroups
    .map((g) => ({ sold: g._sum.quantity ?? 0, parfum: g.parfumId ? parfumById.get(g.parfumId) : undefined }))
    .filter((x) => x.parfum);

  const stockHealth = pct(inStock, totalParfum);
  const completionRate = pct(completed, activeOrders);

  return (
    <div className="space-y-4">
      <style>{DASHBOARD_CSS}</style>
      <div className="dash-rise flex items-center justify-between" style={{ animationDelay: "0ms" }}>
        <h1 className="font-cormorant text-3xl text-heading">Dashboard</h1>
        <span className="dash-live text-xs text-text-muted uppercase tracking-wider">{DAYS} hari terakhir</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <section className="dash-rise lg:col-span-2 rounded-2xl border border-border bg-background p-6 flex flex-col justify-between gap-6" style={{ animationDelay: "80ms" }}>
          <div>
            <p className="text-xs uppercase tracking-wider text-text-muted">Selamat datang</p>
            <h2 className="font-cormorant text-2xl text-heading mt-2">Kelola toko parfum kamu dari sini</h2>
            <p className="text-sm text-text-muted mt-2">
              Pantau pesanan, stok, dan ulasan pelanggan dalam satu tampilan.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" asChild className="px-5 py-2.5 text-xs">
              <Link href="/admin/parfum/new">+ Tambah Parfum</Link>
            </Button>
            <Button variant="secondary" asChild className="px-5 py-2.5 text-xs">
              <Link href="/admin/orders">Lihat Pesanan</Link>
            </Button>
          </div>
        </section>

        <section className="dash-rise lg:col-span-3 rounded-2xl border border-border bg-background p-6" style={{ animationDelay: "160ms" }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-cormorant text-xl text-heading">Aktivitas Toko</h2>
            <span className="text-xs text-text-muted">{DAYS} hari</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KpiTile
              delay={240}
              label="Pesanan"
              value={weekOrders.toLocaleString("id-ID")}
              sub="pesanan masuk"
              values={days.map((d) => orderCount.get(d)!)}
              href="/admin/orders"
            />
            <KpiTile
              delay={320}
              label="Pendapatan"
              value={rupiah(weekRevenue)}
              sub="pesanan terbayar"
              values={days.map((d) => revenue.get(d)!)}
              href="/admin/laporan"
              valueClass="text-xl"
            />
            <KpiTile
              delay={400}
              label="Ulasan"
              value={weekReviews.toLocaleString("id-ID")}
              sub="ulasan baru"
              values={days.map((d) => reviewCount.get(d)!)}
              href="/admin/reviews"
            />
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ProgressCard
          delay={480}
          label="Pesanan selesai"
          value={completionRate}
          detail={`${completed.toLocaleString("id-ID")} dari ${activeOrders.toLocaleString("id-ID")} pesanan aktif`}
        />
        <ProgressCard
          delay={560}
          label="Parfum tersedia"
          value={stockHealth}
          detail={`${inStock.toLocaleString("id-ID")} dari ${totalParfum.toLocaleString("id-ID")} parfum punya stok`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="dash-rise lg:col-span-2 rounded-2xl border border-border bg-background p-6" style={{ animationDelay: "640ms" }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-cormorant text-xl text-heading">Parfum Terlaris</h2>
            <Link href="/admin/parfum" className="text-xs text-text-muted hover:text-primary no-underline">
              Lihat semua →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="border-b border-border text-left text-text-muted text-xs uppercase tracking-wider">
                  <th className="py-2 pr-4 font-medium">Parfum</th>
                  <th className="py-2 pr-4 font-medium">Brand</th>
                  <th className="py-2 pr-4 font-medium text-right">Terjual</th>
                  <th className="py-2 pr-4 font-medium text-right">Stok</th>
                  <th className="py-2 font-medium text-right">Harga</th>
                </tr>
              </thead>
              <tbody>
                {top.map(({ sold, parfum }, i) => (
                  <tr
                    key={parfum!.id}
                    className="dash-rise border-b border-border last:border-0"
                    style={{ animationDelay: `${720 + i * 70}ms` }}
                  >
                    <td className="py-3 pr-4 font-medium text-heading">{parfum!.name}</td>
                    <td className="py-3 pr-4 text-text-muted">{parfum!.brand.name}</td>
                    <td className="py-3 pr-4 text-right text-heading tabular-nums">{sold.toLocaleString("id-ID")}</td>
                    <td
                      className={`py-3 pr-4 text-right tabular-nums ${
                        parfum!.stock <= 0 ? "font-medium text-danger" : "text-text-muted"
                      }`}
                    >
                      {parfum!.stock}
                    </td>
                    <td className="py-3 text-right text-text-muted whitespace-nowrap tabular-nums">
                      {parfum!.price === null ? "Belum diisi" : rupiah(parfum!.price)}
                    </td>
                  </tr>
                ))}
                {top.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-text-muted">
                      Belum ada penjualan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="dash-rise rounded-2xl border border-border bg-background p-6 flex flex-col" style={{ animationDelay: "720ms" }}>
          <h2 className="font-cormorant text-xl text-heading">Skor Stok</h2>
          <p className="text-sm text-text-muted mt-1">
            {stockHealth >= TARGET_STOCK_HEALTH ? "Stok aman" : "Perlu restok"}
          </p>
          <div className="my-6">
            <Gauge value={stockHealth} target={TARGET_STOCK_HEALTH} />
          </div>
          <p className="text-xs text-text-muted text-center mt-auto">
            Target {TARGET_STOCK_HEALTH}% parfum punya stok
          </p>
        </section>
      </div>
    </div>
  );
}

function KpiTile({
  label,
  value,
  sub,
  values,
  href,
  delay,
  valueClass = "text-2xl",
}: {
  delay: number;
  label: string;
  value: string;
  sub: string;
  values: number[];
  href: string;
  valueClass?: string;
}) {
  return (
    <Link
      href={href}
      className="dash-rise dash-lift rounded-xl border border-border bg-surface p-4 hover:border-primary no-underline flex flex-col"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="text-xs uppercase tracking-wider text-text-muted">{label}</span>
      <span className={`font-cormorant text-heading mt-2 ${valueClass}`}>{value}</span>
      <span className="text-xs text-text-muted">{sub}</span>
      <div className="mt-3 text-primary">
        <Sparkline values={values} delay={delay} />
      </div>
    </Link>
  );
}

function Sparkline({ values, delay }: { values: number[]; delay: number }) {
  const w = 200;
  const h = 48;
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? w / (values.length - 1) : w;
  const points = values
    .map((v, i) => `${(i * step).toFixed(1)},${(h - (v / max) * (h - 6) - 3).toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-12" aria-hidden="true">
      <polyline
        className="dash-draw"
        style={{ animationDelay: `${delay + 200}ms` }}
        pathLength={1}
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ProgressCard({
  label,
  value,
  detail,
  delay,
}: {
  label: string;
  value: number;
  detail: string;
  delay: number;
}) {
  return (
    <section className="dash-rise rounded-2xl border border-border bg-background p-6" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <h2 className="font-cormorant text-xl text-heading">{label}</h2>
        <span className="text-sm text-heading tabular-nums">{value}%</span>
      </div>
      <div className="mt-4 h-2 w-full rounded-full bg-surface-soft overflow-hidden">
        <div
          className="dash-grow h-full rounded-full bg-primary"
          style={{ "--w": `${value}%`, animationDelay: `${delay + 200}ms` } as CSSProperties}
        />
      </div>
      <p className="text-xs text-text-muted mt-3">{detail}</p>
    </section>
  );
}

function Gauge({ value, target }: { value: number; target: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, value));
  const off = c * (1 - clamped / 100);
  return (
    <div className="relative w-40 h-40 mx-auto">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-surface-soft)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          className={`dash-ring ${clamped >= target ? "text-success" : "text-warning"}`}
          style={{ "--c": `${c}px`, "--off": `${off}px`, animationDelay: "900ms" } as CSSProperties}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="dash-rise font-cormorant text-4xl text-heading" style={{ animationDelay: "1000ms" }}>{clamped}%</span>
        <span className="text-xs text-text-muted">Target {target}%</span>
      </div>
    </div>
  );
}