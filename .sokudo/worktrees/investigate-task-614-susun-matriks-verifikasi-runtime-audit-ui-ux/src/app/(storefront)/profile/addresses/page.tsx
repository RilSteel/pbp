import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AccountPageShell from "@/components/profile/AccountPageShell";
import AddressBook from "@/components/profile/AddressBook";

export const revalidate = 0;

export default async function ProfileAddressesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile/addresses");
  }

  return (
    <AccountPageShell title="Alamat" backHref="/profile">
      <AddressBook />
    </AccountPageShell>
  );
}
