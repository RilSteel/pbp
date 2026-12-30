import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { parseBody, resetPasswordSchema } from "@/lib/validation";
import { hashResetToken } from "@/lib/reset-token";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";

export async function POST(request: NextRequest) {
  try {
    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;

    if (await rateLimitByIp(request, "reset-password")) {
      logSecurityEvent("rate-limit", "reset-password dibatasi rate limit");
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        { status: 429 },
      );
    }
    await incrementIp(request, "reset-password");

    const parsed = await parseBody(request, resetPasswordSchema);
    if (!parsed.ok) return parsed.response;

    const { token, password } = parsed.data;

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token: hashResetToken(token) },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Token tidak valid atau sudah kedaluwarsa." },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { email: resetToken.email },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 },
        },
      }),
      prisma.passwordResetToken.delete({
        where: { id: resetToken.id },
      }),
    ]);

    logSecurityEvent("auth", "password berhasil di-reset", { email: resetToken.email });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const rateLimitResponse = rateLimitErrorResponse(error);
    if (rateLimitResponse) return rateLimitResponse;
    return NextResponse.json(
      { error: "Gagal reset password. Coba lagi." },
      { status: 500 },
    );
  }
}