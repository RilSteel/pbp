import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ProfileForm from "@/components/profile/ProfileForm";

type Props = {
  userId: string;
};

export default async function ProfileSettings({ userId }: Props) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true, image: true, passwordHash: true },
  });

  const hasPassword = Boolean(user.passwordHash);

  return (
    <>
      <div className="flex justify-end">
        <Link
          href={`/user/${userId}`}
          className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          Lihat Profil Publik
        </Link>
      </div>

      <ProfileForm
        initialName={user.name ?? ""}
        initialImage={user.image}
      />

      <section
        aria-labelledby="security-heading"
        className="rounded-2xl border border-border bg-background p-4 md:p-6"
      >
        <h2
          id="security-heading"
          className="font-cormorant text-xl font-light text-heading pb-3 border-b border-border"
        >
          Keamanan Akun
        </h2>

        <dl className="divide-y divide-border">
          <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
            <dt className="text-sm font-medium text-heading">Email</dt>
            <dd className="min-w-0">
              <span className="block break-all text-sm text-text-muted">
                {user.email ?? "—"}
              </span>
              <span className="mt-1 block text-xs text-text-muted">
                Email terhubung ke akun Google dan tidak bisa diubah di sini.
              </span>
            </dd>
          </div>

          <div className="grid gap-3 py-4 sm:grid-cols-[8rem_1fr_auto] sm:items-center sm:gap-6">
            <dt className="text-sm font-medium text-heading">Password</dt>
            <dd className="text-sm text-text-muted">
              {hasPassword
                ? "••••••••"
                : "Akun ini login dengan Google, tanpa password."}
            </dd>
            {hasPassword && (
              <Link
                href="/profile/security"
                className="inline-flex min-h-11 w-fit items-center justify-center rounded-full border border-border px-5 text-sm font-medium text-heading transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Ubah Password
              </Link>
            )}
          </div>
        </dl>
      </section>
    </>
  );
}
