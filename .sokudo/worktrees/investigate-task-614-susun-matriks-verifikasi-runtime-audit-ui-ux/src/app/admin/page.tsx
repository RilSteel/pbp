import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { auth } from "@/auth";
import { isOwnerRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await auth();
  const canManageAccounts = isOwnerRole(session?.user?.role);
  const [parfumCount, brandCount, artikelCount, noteCount, reviewCount, userCount] = await Promise.all([
    prisma.parfum.count(),
    prisma.brand.count(),
    prisma.artikel.count(),
    prisma.note.count(),
    prisma.review.count(),
    canManageAccounts ? prisma.user.count() : Promise.resolve(null),
  ]);

  const stats = [
    { label: "Parfum", value: parfumCount, href: "/admin/parfum" },
    { label: "Brand", value: brandCount, href: "/admin/brands" },
    { label: "Artikel", value: artikelCount, href: "/admin/artikel" },
    { label: "Notes", value: noteCount, href: "/admin/notes" },
    { label: "Review", value: reviewCount, href: "/admin/reviews" },
    ...(userCount === null ? [] : [{ label: "Akun", value: userCount, href: "/admin/users" }]),
  ];

  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-8">
        Dashboard
      </h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="bg-background border border-border rounded-2xl px-5 py-6 hover:border-primary transition-colors no-underline"
          >
            <div className="text-2xl font-semibold text-heading">{s.value.toLocaleString()}</div>
            <div className="text-xs text-text-muted uppercase tracking-wider mt-1">{s.label}</div>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <QuickLink href="/admin/parfum/new" label="Tambah Parfum Baru" />
        <QuickLink href="/admin/brands/new" label="Tambah Brand Baru" />
        <QuickLink href="/admin/accords" label="Kelola Accord Tags" />
        <QuickLink href="/admin/notes/new" label="Tambah Note Baru" />
      </div>
    </div>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="block border border-border rounded-2xl px-5 py-5 text-sm font-medium text-heading hover:border-primary hover:text-primary transition-colors no-underline"
    >
      {label} →
    </Link>
  );
}
