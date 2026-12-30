import { redirect } from "next/navigation";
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
      <POSDashboard
        initialCart={cart}
        initialProducts={products.items}
        currentUser={{ id: session.user.id, name: session.user.name }}
        initialQuery={sp.q ?? ""}
      />
    </>
  );
}
