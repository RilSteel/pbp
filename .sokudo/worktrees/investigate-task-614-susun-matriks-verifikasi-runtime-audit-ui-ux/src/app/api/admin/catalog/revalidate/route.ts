import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody } from "@/lib/validation";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { revalidateCatalog } from "@/lib/revalidate";
import { isAdminRole } from "@/lib/roles";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;
    if (!isAdminRole(session?.user?.role)) {
      return NextResponse.json({ error: "Cuma admin yang bisa menginvalidasi katalog." }, { status: 403 });
    }

    const parsed = await parseBody(request, z.object({}).strict());
    if (!parsed.ok) return parsed.response;
    if (await rateLimitByIp(request, "catalog-revalidate", { sensitive: true })) {
      return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
    }
    await incrementIp(request, "catalog-revalidate", { sensitive: true });
    revalidateCatalog();
    return NextResponse.json({ revalidated: true });
  } catch (error) {
    const rateLimitResponse = rateLimitErrorResponse(error);
    if (rateLimitResponse) return rateLimitResponse;
    return NextResponse.json({ error: "Gagal menginvalidasi katalog. Coba lagi nanti." }, { status: 500 });
  }
}
