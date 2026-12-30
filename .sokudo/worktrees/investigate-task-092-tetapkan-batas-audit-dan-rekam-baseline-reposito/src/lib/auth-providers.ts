import Google from "next-auth/providers/google";
import type { Provider } from "next-auth/providers";
import { createLogger } from "@/lib/logger";


const authLogger = createLogger("auth");

export const GOOGLE_CALLBACK_PATH = "/api/auth/callback/google";

export type GoogleOAuthEnv = {
  googleId?: string;
  googleSecret?: string;
};

export function readGoogleOAuthEnv(env: NodeJS.ProcessEnv = process.env): GoogleOAuthEnv {
  return { googleId: env.AUTH_GOOGLE_ID, googleSecret: env.AUTH_GOOGLE_SECRET };
}

export function buildGoogleCallbackUrl(baseUrl: string, providerId = "google"): string {
  const base = baseUrl.replace(/\/+$/, "");
  return `${base}/api/auth/callback/${providerId}`;
}

function isSet(value: string | undefined): boolean {
  return !!value && value.trim() !== "";
}

export function buildProviders(env: GoogleOAuthEnv): Provider[] {
  const hasId = isSet(env.googleId);
  const hasSecret = isSet(env.googleSecret);

  if (hasId && hasSecret) {
    return [
      Google({
        clientId: env.googleId as string,
        clientSecret: env.googleSecret as string,
      }),
    ];
  }

  if (hasId !== hasSecret) {
    authLogger.warn(
      "konfigurasi Google OAuth tidak lengkap — provider Google dinonaktifkan, login Credentials tetap jalan",
      { code: "google_config_mismatch", provider: "google", hasId, hasSecret },
    );
  }

  return [];
}

export function getAuthProviders(): Provider[] {
  return buildProviders(readGoogleOAuthEnv());
}
