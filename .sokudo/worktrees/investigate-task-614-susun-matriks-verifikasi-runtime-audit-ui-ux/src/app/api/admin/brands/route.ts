import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { parseBody, brandSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa nambah brand." }, { status: 403 });
  }

  const parsed = await parseBody(request, brandSchema);
  if (!parsed.ok) return parsed.response;

  const { name } = parsed.data;
  const slug = slugify(name);
  const existing = await prisma.brand.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: `Brand "${name}" udah ada.` }, { status: 409 });
  }

  const brand = await prisma.brand.create({ data: { name, slug } });
  revalidateCatalog();
  return NextResponse.json(brand, { status: 201 });
}
