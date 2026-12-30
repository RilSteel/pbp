import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import ProfileForm from "@/components/profile/ProfileForm";
import AddressBook from "@/components/profile/AddressBook";
import ChangePasswordForm from "@/components/profile/ChangePasswordForm";
import InvoiceHistory from "@/components/profile/InvoiceHistory";
import ProfileOrders from "@/components/profile/ProfileOrders";

export const metadata = { robots: { index: false } };
export const revalidate = 0;

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile");
  }

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { name: true, email: true, image: true, website: true, passwordHash: true },
  });

  return (
    <>
      <main className="pt-28 pb-20 px-4 md:px-8 lg:px-12 max-w-lg mx-auto">
        <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
          Profil Kamu
        </h1>
        <p className="text-sm text-text-muted mb-8">
          Nama & foto ini yang bakal muncul di review dan vote performa yang kamu kasih.
        </p>
        <ProfileForm
          initialName={user.name ?? ""}
          initialImage={user.image}
          initialWebsite={user.website}
          email={user.email}
        />
        <Suspense fallback={<p role="status" className="mt-8 text-sm text-text-muted">Memuat ringkasan pesanan...</p>}>
          <ProfileOrders userId={session.user.id} />
        </Suspense>
        <AddressBook />
        <ChangePasswordForm hasPassword={Boolean(user.passwordHash)} />
        <Suspense fallback={<p role="status" className="mt-8 text-sm text-text-muted">Memuat riwayat invoice...</p>}>
          <InvoiceHistory userId={session.user.id} />
        </Suspense>
      </main>
    </>
  );
}
