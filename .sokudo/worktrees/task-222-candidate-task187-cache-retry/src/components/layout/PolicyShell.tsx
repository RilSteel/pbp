import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ShieldAlert } from "lucide-react";

type PolicyShellProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

export default function PolicyShell({ title, description, children }: PolicyShellProps) {
  return (
    <>
      <Navbar />
      <main className="pt-28 pb-20 px-4 md:px-8 lg:px-12 max-w-3xl mx-auto">
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-8">
          <ShieldAlert size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 leading-relaxed">
            [DRAFT — perlu review legal/& marketing sebelum dipublikasikan].
          </p>
        </div>

        <h1 className="font-cormorant text-4xl font-light text-heading mb-4">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-text-muted leading-relaxed mb-8">{description}</p>
        )}

        <div className="prose-sm flex flex-col gap-6">{children}</div>
      </main>
      <Footer />
    </>
  );
}