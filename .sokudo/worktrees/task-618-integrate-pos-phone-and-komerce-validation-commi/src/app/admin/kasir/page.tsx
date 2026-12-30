import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { getCart } from "@/lib/cart-service";
import { getParfumListDb } from "@/lib/parfum-service";
import POSDashboard from "@/components/cashier/POSDashboard";

export const revalidate = 0;

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function KasirPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/admin/kasir");
  }

  const sp = await searchParams;

  const [cart, products] = await Promise.all([
    getCart(session.user.id),
    getParfumListDb({ pageSize: 60 }),
  ]);

  return (
    <>
      <p className="mb-3 text-right text-sm"><Link href="/admin/kasir/transaksi" className="text-primary underline underline-offset-4 focus:outline-none focus:ring-2 focus:ring-primary">Riwayat Transaksi</Link></p>
      <POSDashboard
        initialCart={cart}
        initialProducts={products.items}
        currentUser={{ id: session.user.id, name: session.user.name }}
        initialQuery={sp.q ?? ""}
      />
    </>
  );
}
