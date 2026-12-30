import Link from "next/link";

type AccountPageShellProps = {
  title: string;
  description?: string;
  backHref?: string;
  children: React.ReactNode;
};

export default function AccountPageShell({
  title,
  description,
  backHref,
  children,
}: AccountPageShellProps) {
  return (
    <main className="mx-auto max-w-lg px-4 pb-20 pt-28 md:px-8 lg:px-12">
      <header className="mb-8">
        {backHref && (
          <Link
            href={backHref}
            className="mb-4 inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Kembali ke Akun
          </Link>
        )}
        <h1 className="font-cormorant text-3xl font-light text-heading">{title}</h1>
        {description && <p className="mt-2 text-sm text-text-muted">{description}</p>}
      </header>
      {children}
    </main>
  );
}
