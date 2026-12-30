import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseBody, parfumCreateSchema } from "@/lib/validation";
import { recordOpeningBalance } from "@/lib/stock-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

const DEFAULT_BG_GRADIENT = "linear-gradient(135deg, #E8D5C0, #D4B896)";
const DEFAULT_EMOJI = "🧴";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa nambah parfum." }, { status: 403 });
  }

  const parsed = await parseBody(request, parfumCreateSchema);
  if (!parsed.ok) return parsed.response;

  const {
    name, slug, brandId, gender, concentration, sillage, projection,
    longevityLabel, year, description, dupeInfo, imageUrl,
    price, volume, weightGram, stock,
  } = parsed.data;

  const existing = await prisma.parfum.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      { error: `Slug "${slug}" udah kepake parfum lain — coba ganti nama sedikit.` },
      { status: 409 }
    );
  }

  const parfum = await prisma.$transaction(async (tx) => {
    const created = await tx.parfum.create({
      data: {
        name, slug, brandId,
        gender,
        concentration: concentration ?? null,
        sillage: sillage ?? null,
        projection: projection ?? null,
        longevityLabel: longevityLabel ?? null,
        year: year ?? null,
        description,
        dupeInfo: dupeInfo ?? null,
        price: price ?? null,
        volume: volume ?? null,
        weightGram: weightGram ?? 1000,
        stock,
        imageUrl: imageUrl ?? null,
        emoji: DEFAULT_EMOJI,
        bgGradient: DEFAULT_BG_GRADIENT,
        rating: 0,
      },
    });
    await recordOpeningBalance(tx, created.id, created.name, stock, session.user.id);
    return created;
  });

  revalidateCatalog();
  return NextResponse.json(parfum, { status: 201 });
}
