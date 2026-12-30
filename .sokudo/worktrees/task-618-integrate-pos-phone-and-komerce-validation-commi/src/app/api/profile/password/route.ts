import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { changeOwnPassword, PasswordChangeError } from "@/lib/profile-password-service";
import { sameOriginGuard } from "@/lib/csrf";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { changePasswordSchema, parseBody } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  try {
    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Harus login." }, { status: 401 });
    }

    if (await rateLimitByIp(request, "profile-password")) {
      return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
    }
    await incrementIp(request, "profile-password");

    const parsed = await parseBody(request, changePasswordSchema);
    if (!parsed.ok) return parsed.response;
    const { currentPassword, newPassword } = parsed.data;

    await changeOwnPassword(session.user.id, { currentPassword, newPassword });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof PasswordChangeError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const rateLimitResponse = rateLimitErrorResponse(error);
    if (rateLimitResponse) return rateLimitResponse;
    return NextResponse.json({ error: "Gagal mengubah password. Coba lagi." }, { status: 500 });
  }
}
