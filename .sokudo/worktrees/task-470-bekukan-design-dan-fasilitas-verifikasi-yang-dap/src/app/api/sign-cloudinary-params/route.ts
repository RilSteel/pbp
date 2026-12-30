import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { auth } from "@/auth";
import { sameOriginGuard } from "@/lib/csrf";
import { getCloudinaryApiKey, getCloudinaryApiSecret } from "@/lib/env";
import { getProfileImageFolder, PROFILE_IMAGE_PUBLIC_ID } from "@/lib/profile-image";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { parseBody } from "@/lib/validation";
import { isAdminRole } from "@/lib/roles";

const signingSchema = z.object({
  paramsToSign: z.object({
    timestamp: z.number().int().refine((value) => Math.abs(Date.now() / 1000 - value) <= 300),
    folder: z.string().max(240).optional(),
    public_id: z.string().max(240).optional(),
    source: z.literal("uw").optional(),
    custom_coordinates: z.string().max(80).regex(/^\d+,\d+,[1-9]\d*,[1-9]\d*$/).optional(),
  }).strict(),
}).strict();

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Harus login untuk mengunggah foto." }, { status: 401 });
    }
    const originCheck = sameOriginGuard(request);
    if (originCheck) return originCheck;

    if (await rateLimitByIp(request, "cloudinary-sign", { sensitive: true })) {
      return NextResponse.json({ error: "Terlalu banyak unggahan. Coba lagi nanti." }, { status: 429 });
    }
    await incrementIp(request, "cloudinary-sign", { sensitive: true });

    const parsed = await parseBody(request, signingSchema);
    if (!parsed.ok) return parsed.response;
    const params = parsed.data.paramsToSign;
    const profileFolder = getProfileImageFolder(session.user.id);
    const isProfile = !isAdminRole(session.user.role) || params.folder === profileFolder;
    let validatedParams: Record<string, string | number>;

    if (isProfile) {
      if (params.custom_coordinates !== undefined) {
        return NextResponse.json({ error: "Parameter unggahan profil tidak diizinkan." }, { status: 400 });
      }
      if ((params.folder !== undefined && params.folder !== profileFolder) ||
          (params.public_id !== undefined && params.public_id !== PROFILE_IMAGE_PUBLIC_ID)) {
        return NextResponse.json({ error: "Hanya boleh mengunggah foto profil sendiri." }, { status: 403 });
      }
      validatedParams = {
        timestamp: params.timestamp,
        ...(params.source !== undefined ? { source: params.source } : {}),
        folder: profileFolder,
        public_id: PROFILE_IMAGE_PUBLIC_ID,
      };
    } else {
      if (params.folder !== undefined && params.folder !== "vie-fragrance") {
        return NextResponse.json({ error: "Folder unggahan tidak diizinkan." }, { status: 403 });
      }
      if (params.public_id !== undefined) {
        return NextResponse.json({ error: "Parameter unggahan admin tidak diizinkan." }, { status: 400 });
      }
      validatedParams = {
        timestamp: params.timestamp,
        ...(params.source !== undefined ? { source: params.source } : {}),
        ...(params.folder !== undefined ? { folder: "vie-fragrance" } : {}),
        ...(params.custom_coordinates !== undefined ? { custom_coordinates: params.custom_coordinates } : {}),
      };
    }

    const apiSecret = getCloudinaryApiSecret();
    if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !getCloudinaryApiKey() || !apiSecret) {
      return NextResponse.json({ error: "Unggah foto belum dikonfigurasi." }, { status: 500 });
    }
    const signature = cloudinary.utils.api_sign_request(validatedParams, apiSecret);
    return NextResponse.json({ signature }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const rateLimitResponse = rateLimitErrorResponse(error);
    if (rateLimitResponse) return rateLimitResponse;
    return NextResponse.json({ error: "Gagal menyiapkan unggahan foto. Coba lagi." }, { status: 500 });
  }
}
