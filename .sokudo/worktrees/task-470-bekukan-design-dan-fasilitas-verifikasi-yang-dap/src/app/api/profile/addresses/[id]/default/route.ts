import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { AddressBusinessError, setDefaultUserAddress } from "@/lib/address-service";
import { sameOriginGuard } from "@/lib/csrf";
import { createLogger } from "@/lib/logger";
import { revalidateCatalog } from "@/lib/revalidate";
import { addressSetDefaultSchema, parseBody } from "@/lib/validation";

type Props = { params: Promise<{ id: string }> };

const logger = createLogger("api-profile-addresses-default");
const headers = { "Cache-Control": "private, no-store" };

export async function PATCH(request: NextRequest, { params }: Props) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Harus login dulu." }, { status: 401, headers });
    }

    const originCheck = sameOriginGuard(request);
    if (originCheck) {
      originCheck.headers.set("Cache-Control", "private, no-store");
      return originCheck;
    }

    const parsed = await parseBody(request, addressSetDefaultSchema);
    if (!parsed.ok) {
      parsed.response.headers.set("Cache-Control", "private, no-store");
      return parsed.response;
    }

    const { id } = await params;
    const { addresses, changed } = await setDefaultUserAddress(session.user.id, id);
    if (changed) revalidateCatalog();
    return NextResponse.json({ addresses }, { status: 200, headers });
  } catch (error) {
    if (error instanceof AddressBusinessError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers });
    }
    logger.error("PATCH /api/profile/addresses/[id]/default gagal", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.json(
      { error: "Gagal memproses alamat. Coba lagi." },
      { status: 500, headers }
    );
  }
}
