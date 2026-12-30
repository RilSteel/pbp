import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { parseBody, artikelUpdateSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json(
      { error: "Cuma admin yang bisa ubah artikel." },
      { status: 403 },
    );
  }

  const { id } = await params;

  const parsed = await parseBody(request, artikelUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const {
    title,
    slug,
    tag,
    author,
    readTime,
    excerpt,
    imageUrl,
    large,
    content,
  } = parsed.data;

  const existing = await prisma.artikel.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Artikel gak ketemu." }, { status: 404 });
  }

  if (slug && slug !== existing.slug) {
    const slugTaken = await prisma.artikel.findUnique({ where: { slug } });
    if (slugTaken) {
      return NextResponse.json(
        { error: `Slug "${slug}" udah kepake artikel lain.` },
        { status: 409 },
      );
    }
  }

  const toNullableStr = (v: unknown): string | null | undefined =>
    v === undefined ? undefined : v === "" ? null : String(v);

  const data: Prisma.ArtikelUpdateInput = {};
  if (title !== undefined) data.title = title;
  if (slug !== undefined) data.slug = slug;
  if (tag !== undefined) data.tag = tag;
  if (author !== undefined) data.author = author;
  if (readTime !== undefined) data.readTime = readTime;
  if (excerpt !== undefined) data.excerpt = excerpt;
  if (imageUrl !== undefined) data.imageUrl = toNullableStr(imageUrl);
  if (typeof large === "boolean") data.large = large;

  if (content !== undefined) {
    if (!Array.isArray(content) || content.length > 500) {
      return NextResponse.json(
        { error: "Konten artikel gak valid." },
        { status: 400 },
      );
    }
    const blocks: Array<{
      type: "PARAGRAPH" | "HEADING" | "CALLOUT";
      text: string;
      order: number;
    }> = [];
    for (let i = 0; i < content.length; i++) {
      const b = content[i];
      const type = typeof b?.type === "string" ? b.type : null;
      const text = typeof b?.text === "string" ? b.text.trim() : null;
      if (
        (type !== "PARAGRAPH" && type !== "HEADING" && type !== "CALLOUT") ||
        !text ||
        text.length > 10_000
      ) {
        return NextResponse.json(
          { error: `Blok konten nomor ${i + 1} gak valid.` },
          { status: 400 },
        );
      }
      blocks.push({ type, text, order: i });
    }
    data.content = {
      deleteMany: {},
      create: blocks,
    };
  }

  const artikel = await prisma.artikel.update({
    where: { id },
    data,
  });

  revalidateCatalog();
  return NextResponse.json(artikel);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json(
      { error: "Cuma admin yang bisa hapus artikel." },
      { status: 403 },
    );
  }

  const { id } = await params;
  const existing = await prisma.artikel.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Artikel gak ketemu." }, { status: 404 });
  }

  await prisma.artikel.delete({ where: { id } });

  revalidateCatalog();
  return NextResponse.json({ ok: true });
}
