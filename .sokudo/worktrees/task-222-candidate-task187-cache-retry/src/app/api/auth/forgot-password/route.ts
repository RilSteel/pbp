import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { generateId } from "@/lib/uuid";
import { getAppUrl } from "@/lib/env";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { parseBody, forgotPasswordSchema } from "@/lib/validation";
import { hashResetToken } from "@/lib/reset-token";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";

export async function POST(request: NextRequest) {
  try {
    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;

    if (await rateLimitByIp(request, "forgot-password")) {
      logSecurityEvent("rate-limit", "forgot-password dibatasi rate limit");
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        { status: 429 },
      );
    }

    const parsed = await parseBody(request, forgotPasswordSchema);
    if (!parsed.ok) return parsed.response;

    const { email } = parsed.data;

    await incrementIp(request, "forgot-password");

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      return NextResponse.json({ ok: true });
    }

    const token = generateId();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: { email, token: hashResetToken(token), expiresAt },
    });

    const resetLink = `${getAppUrl()}/reset-password/${token}`;

    void sendPasswordResetEmail(email, resetLink).catch(() => {});

    logSecurityEvent("auth", "reset password diminta", { email });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const rateLimitResponse = rateLimitErrorResponse(error);
    if (rateLimitResponse) return rateLimitResponse;
    return NextResponse.json(
      { error: "Gagal memproses. Coba lagi." },
      { status: 500 },
    );
  }
}
