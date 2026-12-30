import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AccountPageShell from "@/components/profile/AccountPageShell";
import ProfileForm from "@/components/profile/ProfileForm";
import { prisma } from "@/lib/prisma";

export const revalidate = 0;

export default async function ProfileDetailsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile/details");
  }

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { name: true, email: true, image: true },
  });

  return (
    <AccountPageShell
      title="Profil"
      description="Nama dan foto ini tampil pada review serta vote performa yang kamu berikan."
      backHref="/profile"
    >
      <Link
        href={`/user/${session.user.id}`}
        className="mb-6 inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        Profil Publik
      </Link>
      <ProfileForm
        initialName={user.name ?? ""}
        initialImage={user.image}
        email={user.email}
      />
    </AccountPageShell>
  );
}
