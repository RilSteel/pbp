import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { parseBody, registerSchema } from "@/lib/validation";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";

export async function POST(request: NextRequest) {
  try {
    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;

    if (await rateLimitByIp(request, "register")) {
      logSecurityEvent("rate-limit", "register dibatasi rate limit");
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        { status: 429 },
      );
    }

    const parsed = await parseBody(request, registerSchema);
    if (!parsed.ok) return parsed.response;

    const { name, email, password } = parsed.data;

    await incrementIp(request, "register");

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ ok: true });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        email,
        name: name || email.split("@")[0],
        passwordHash,
      },
    });

    logSecurityEvent("auth", "registrasi akun baru", { email });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const rateLimitResponse = rateLimitErrorResponse(error);
    if (rateLimitResponse) return rateLimitResponse;
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Gagal mendaftar. Coba lagi." },
      { status: 500 },
    );
  }
}