import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseBody, performanceVoteSchema } from "@/lib/validation";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user) {
    return NextResponse.json({ error: "Harus login buat vote performa." }, { status: 401 });
  }

  const parsed = await parseBody(request, performanceVoteSchema);
  if (!parsed.ok) return parsed.response;

  const { parfumId, longevity, sillage, projection } = parsed.data;

  const parfum = await prisma.parfum.findUnique({ where: { id: parfumId } });
  if (!parfum) {
    return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
  }

  const vote = await prisma.performanceVote.upsert({
    where: { parfumId_userId: { parfumId, userId: session.user.id } },
    update: { longevity, sillage, projection },
    create: { parfumId, userId: session.user.id, longevity, sillage, projection },
  });

  const agg = await prisma.performanceVote.aggregate({
    where: { parfumId },
    _avg: { longevity: true, sillage: true, projection: true },
    _count: true,
  });

  const toPercent = (avg: number | null) =>
    avg === null ? null : Math.round(avg * 20);

  revalidateCatalog();
  return NextResponse.json({
    myVote: { longevity: vote.longevity, sillage: vote.sillage, projection: vote.projection },
    aggregate: {
      longevity: toPercent(agg._avg.longevity),
      sillage: toPercent(agg._avg.sillage),
      projection: toPercent(agg._avg.projection),
      totalVotes: agg._count,
    },
  });
}
