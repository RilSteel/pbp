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
    <section className="min-w-0 space-y-6">
      <header>
        {backHref && (
          <Link
            href={backHref}
            className="mb-3 inline-block text-sm text-text-muted hover:underline md:hidden"
          >
            ← Kembali
          </Link>
        )}
        <h2 className="font-cormorant text-2xl font-light text-heading">{title}</h2>
        {description && <p className="mt-2 text-sm text-text-muted">{description}</p>}
      </header>
      {children}
    </section>
  );
}