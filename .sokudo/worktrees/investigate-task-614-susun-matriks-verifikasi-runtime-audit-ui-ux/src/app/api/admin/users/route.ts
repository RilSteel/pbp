import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { parseBody, registerSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { isOwnerRole } from "@/lib/roles";

const unauthorizedResponse = () => NextResponse.json(
  { error: "Anda tidak berwenang mengelola akun." },
  { status: 403 },
);

export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!isOwnerRole(session.user.role)) return unauthorizedResponse();

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const PAGE_SIZE = 10;

  const where: Prisma.UserWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" as Prisma.QueryMode } }, { email: { contains: q, mode: "insensitive" as Prisma.QueryMode } }] }
    : {};

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const skip = (page - 1) * PAGE_SIZE;

  const users = await prisma.user.findMany({
    where,
    select: { id: true, name: true, email: true, role: true, createdAt: true, _count: { select: { reviews: true } } },
    orderBy: { createdAt: "desc" },
    skip,
    take: PAGE_SIZE,
  });

  return NextResponse.json({ users, total, totalPages, currentPage: page });
}

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!isOwnerRole(session.user.role)) return unauthorizedResponse();

  const parsed = await parseBody(request, registerSchema);
  if (!parsed.ok) return parsed.response;

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: `Email ${email} sudah terdaftar.` }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: "user" },
    select: { id: true, name: true, email: true, role: true },
  });

  revalidateCatalog();
  return NextResponse.json(user, { status: 201 });
}
