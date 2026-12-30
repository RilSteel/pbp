import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { isOwnProfileImageUrl } from "@/lib/profile-image";
import { sameOriginGuard } from "@/lib/csrf";
import { logSecurityEvent } from "@/lib/security-log";
import { parseBody, profileUpdateSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  const parsed = await parseBody(request, profileUpdateSchema);
  if (!parsed.ok) return parsed.response;
  const { name, image, website } = parsed.data;

  if (typeof image === "string" && !isOwnProfileImageUrl(image, session.user.id, process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME)) {
    return NextResponse.json({ error: "Foto harus dari unggahan profil milikmu sendiri." }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name,
      ...(image !== undefined ? { image: image ?? null } : {}),
      ...(website !== undefined ? { website: website ?? null } : {}),
    },
  });

  revalidateCatalog();
  logSecurityEvent("profile", "profil diubah", { userId: session.user.id });
  return NextResponse.json({ name: user.name, image: user.image, website: user.website });
}
