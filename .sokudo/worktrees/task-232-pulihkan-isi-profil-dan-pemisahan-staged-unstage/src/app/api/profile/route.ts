import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { isSafeImageSrc } from "@/lib/format";
import { sameOriginGuard } from "@/lib/csrf";
import { logSecurityEvent } from "@/lib/security-log";

function isValidWebsite(raw: string): boolean {
  if (raw.length > 200) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.length > 0;
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Harus login." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  const body = await request.json();
  const { name, image, website } = body as { name?: unknown; image?: unknown; website?: unknown };

  if (typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "Nama gak boleh kosong." }, { status: 400 });
  }
  if (name.trim().length > 50) {
    return NextResponse.json({ error: "Nama maksimal 50 karakter." }, { status: 400 });
  }
  if (image !== null && image !== undefined && typeof image !== "string") {
    return NextResponse.json({ error: "Format foto gak valid." }, { status: 400 });
  }
  if (typeof image === "string" && !isSafeImageSrc(image)) {
    return NextResponse.json({ error: "Foto harus dari sumber tepercaya." }, { status: 400 });
  }
  if (website !== undefined && website !== null) {
    if (typeof website !== "string" || !isValidWebsite(website)) {
      return NextResponse.json({ error: "Website harus URL http/https yang valid." }, { status: 400 });
    }
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: name.trim(),
      ...(image !== undefined ? { image: image ?? null } : {}),
      ...(website !== undefined ? { website: website ?? null } : {}),
    },
  });

  revalidateCatalog();
  logSecurityEvent("profile", "profil diubah", { userId: session.user.id });
  return NextResponse.json({ name: user.name, image: user.image, website: user.website });
}