import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCart } from "@/lib/cart-service";
import CartView from "@/components/cashier/CartView";

export const revalidate = 0;

export default async function KasirCartPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/admin/kasir/cart");
  }

  const cart = await getCart(session.user.id);

  return (
    <div className="py-6">
      <h1 className="font-cormorant text-2xl text-heading mb-6">Keranjang Kasir</h1>
      <CartView initialCart={cart} checkoutHref="/admin/kasir/checkout" />
    </div>
  );
}
