import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseBody, artikelSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

const DEFAULT_BG_GRADIENT = "linear-gradient(135deg, #E8D5C0, #D4B896)";
const DEFAULT_EMOJI = "📝";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json(
      { error: "Cuma admin yang bisa nambah artikel." },
      { status: 403 },
    );
  }

  const parsed = await parseBody(request, artikelSchema);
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

  const existing = await prisma.artikel.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      {
        error: `Slug "${slug}" udah kepake artikel lain — coba ganti judul sedikit.`,
      },
      { status: 409 },
    );
  }

  const artikel = await prisma.artikel.create({
    data: {
      title,
      slug,
      tag: tag || "Edukasi",
      author: author || "Tim Redaksi",
      readTime: readTime || "5 menit baca",
      excerpt,
      imageUrl: imageUrl ?? null,
      large: Boolean(large),
      emoji: DEFAULT_EMOJI,
      bgGradient: DEFAULT_BG_GRADIENT,
      ...(content && content.length > 0
        ? {
            content: {
              create: content.map((b, i) => ({
                type: b.type,
                text: b.text,
                order: i,
              })),
            },
          }
        : {}),
    },
  });

  revalidateCatalog();
  return NextResponse.json(artikel, { status: 201 });
}
