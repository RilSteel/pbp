import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { parseBody, noteSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa nambah note." }, { status: 403 });
  }

  const parsed = await parseBody(request, noteSchema);
  if (!parsed.ok) return parsed.response;

  const { label, emoji, imageUrl, category, description, color, accent } = parsed.data;

  const slug = slugify(label);
  const existing = await prisma.note.findFirst({ where: { OR: [{ slug }, { label }] } });
  if (existing) {
    return NextResponse.json(
      { error: `Note "${label}" udah ada.` },
      { status: 409 }
    );
  }

  const note = await prisma.note.create({
    data: {
      label, slug, imageUrl: imageUrl ?? null, category, description, color, accent,
      emoji: emoji || "✨",
    },
  });

  revalidateCatalog();
  return NextResponse.json(note, { status: 201 });
}
