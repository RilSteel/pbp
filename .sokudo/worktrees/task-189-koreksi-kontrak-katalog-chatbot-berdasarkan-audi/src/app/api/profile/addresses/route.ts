import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { AddressBusinessError, createUserAddress, getUserAddresses } from "@/lib/address-service";
import { sameOriginGuard } from "@/lib/csrf";
import { createLogger } from "@/lib/logger";
import { revalidateCatalog } from "@/lib/revalidate";
import { addressCreateSchema, parseBody } from "@/lib/validation";

const logger = createLogger("api-profile-addresses");
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Harus login dulu." }, { status: 401, headers });
    }

    const addresses = await getUserAddresses(session.user.id);
    return NextResponse.json({ addresses }, { status: 200, headers });
  } catch (error) {
    logger.error("GET /api/profile/addresses gagal", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.json(
      { error: "Gagal memproses alamat. Coba lagi." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const parsed = await parseBody(request, addressCreateSchema);
    if (!parsed.ok) {
      parsed.response.headers.set("Cache-Control", "private, no-store");
      return parsed.response;
    }

    const addresses = await createUserAddress(session.user.id, parsed.data);
    revalidateCatalog();
    return NextResponse.json({ addresses }, { status: 201, headers });
  } catch (error) {
    if (error instanceof AddressBusinessError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers });
    }
    logger.error("POST /api/profile/addresses gagal", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.json(
      { error: "Gagal memproses alamat. Coba lagi." },
      { status: 500, headers }
    );
  }
}
