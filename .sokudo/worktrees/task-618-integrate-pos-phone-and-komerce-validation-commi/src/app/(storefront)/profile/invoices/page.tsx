import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AccountPageShell from "@/components/profile/AccountPageShell";
import InvoiceHistory from "@/components/profile/InvoiceHistory";

export const revalidate = 0;

export default async function ProfileInvoicesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile/invoices");
  }

  return (
    <AccountPageShell title="Invoice" backHref="/profile">
      <Suspense
        fallback={<p role="status" className="text-sm text-text-muted">Memuat riwayat invoice...</p>}
      >
        <InvoiceHistory userId={session.user.id} reloadHref="/profile/invoices" />
      </Suspense>
    </AccountPageShell>
  );
}
