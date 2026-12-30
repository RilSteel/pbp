import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AccountPageShell from "@/components/profile/AccountPageShell";
import ProfileOrders from "@/components/profile/ProfileOrders";

export const revalidate = 0;

export default async function ProfileOrdersPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile/orders");
  }

  return (
    <AccountPageShell title="Pesanan" backHref="/profile">
      <Suspense
        fallback={<p role="status" className="text-sm text-text-muted">Memuat ringkasan pesanan...</p>}
      >
        <ProfileOrders userId={session.user.id} reloadHref="/profile/orders" />
      </Suspense>
    </AccountPageShell>
  );
}
