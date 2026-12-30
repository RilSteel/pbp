import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseBody, accordSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa nambah accord." }, { status: 403 });
  }

  const parsed = await parseBody(request, accordSchema);
  if (!parsed.ok) return parsed.response;

  const name = parsed.data.name;
  const existing = await prisma.accordTag.findUnique({ where: { name } });
  if (existing) {
    return NextResponse.json({ error: `Accord "${name}" udah ada.` }, { status: 409 });
  }

  const tag = await prisma.accordTag.create({ data: { name } });
  revalidateCatalog();
  return NextResponse.json(tag, { status: 201 });
}
