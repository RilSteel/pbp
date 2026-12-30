import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isOwnerRole } from "@/lib/roles";

export default async function AdminUsersLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/admin/users");
  }
  if (!isOwnerRole(session.user.role)) {
    redirect("/admin");
  }
  return children;
}
