import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { auth } from "@/auth";
import { sameOriginGuard } from "@/lib/csrf";
import { getCloudinaryApiKey, getCloudinaryApiSecret } from "@/lib/env";

export async function POST(request: NextRequest) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (session?.user?.role !== "admin") {
    return NextResponse.json(
      { error: "Cuma admin yang bisa upload foto." },
      { status: 403 }
    );
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = getCloudinaryApiKey();
  const apiSecret = getCloudinaryApiSecret();

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Cloudinary belum dikonfigurasi — cek .env (NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)." },
      { status: 500 }
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });

  const body = await request.json();
  const { paramsToSign } = body as { paramsToSign: Record<string, unknown> };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    apiSecret
  );

  return NextResponse.json({ signature });
}
