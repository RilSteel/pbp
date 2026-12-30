import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AccountPageShell from "@/components/profile/AccountPageShell";
import ChangePasswordForm from "@/components/profile/ChangePasswordForm";
import { prisma } from "@/lib/prisma";

export const revalidate = 0;

export default async function ProfileSecurityPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile/security");
  }

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });

  return (
    <AccountPageShell title="Keamanan" backHref="/profile">
      <ChangePasswordForm hasPassword={Boolean(user.passwordHash)} />
    </AccountPageShell>
  );
}
