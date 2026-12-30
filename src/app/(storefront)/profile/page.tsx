import { redirect } from "next/navigation";
import { auth } from "@/auth";
import ProfileSettings from "@/components/profile/ProfileSettings";

export const revalidate = 0;

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile");
  }

  return <ProfileSettings userId={session.user.id} />;
}