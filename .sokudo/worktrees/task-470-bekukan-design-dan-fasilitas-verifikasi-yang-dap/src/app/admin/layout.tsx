import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AdminNav from "@/components/admin/AdminNav";
import { isAdminRole } from "@/lib/roles";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/api/auth/signin?callbackUrl=/admin/parfum");
  }
  if (!isAdminRole(session.user.role)) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-surface">
      <AdminNav role={session.user.role} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>
    </div>
  );
}
