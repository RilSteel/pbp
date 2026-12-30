
const REQUIRED_ALWAYS: string[] = ["DATABASE_URL", "AUTH_SECRET"];

const REQUIRED_IN_PROD: string[] = [
  "AUTH_GOOGLE_ID",
  "AUTH_GOOGLE_SECRET",
  "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "NEXT_PUBLIC_WHATSAPP_NUMBER",
  "CRON_SECRET",
  "RAJAONGKIR_ORIGIN_ID",
];

const REQUIRED_IN_PROD_HARD: string[] = ["RESEND_API_KEY"];

export function validateEnv(): void {
  const missingAlways = REQUIRED_ALWAYS.filter((key) => !process.env[key]);

  if (missingAlways.length > 0) {
    const message = `[env] Environment variable WAJIB belum diisi: ${missingAlways.join(", ")}. ` +
      `Lihat .env.example. code:"env_validation_failed".`;
    console.error(message);
    throw new Error(message);
  }

  for (const key of ["DATABASE_URL", "DIRECT_URL"] as const) {
    const val = process.env[key];
    if (val?.startsWith("prisma+postgres://")) {
      const message = `[env] ${key} memakai skema prisma+postgres:// yang tidak didukung — ganti ke postgres:// (lihat .env.example). code:"env_validation_failed".`;
      console.error(message);
      throw new Error(message);
    }
  }

  if (process.env.NODE_ENV !== "production") return;

  const missingHard = REQUIRED_IN_PROD_HARD.filter((key) => !process.env[key]);
  if (missingHard.length > 0) {
    const message = `[env] Environment variable WAJIB di production belum diisi: ${missingHard.join(", ")}. ` +
      "Tanpa ini email tidak terkirim dan fallback log bisa membocorkan token reset password. Lihat .env.example. " +
      'code:"env_validation_failed".';
    console.error(message);
    throw new Error(message);
  }

  const missingProd = REQUIRED_IN_PROD.filter((key) => !process.env[key]);
  if (missingProd.length > 0) {
    console.warn(
      `[env] PERINGATAN (production): env berikut belum diisi dan fitur terkait ` +
        `tidak akan bekerja penuh: ${missingProd.join(", ")}. Cek .env.example untuk detail.`
    );
  }
}

export function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL;
}

export function getRajaOngkirApiKey(): string | undefined {
  return process.env.RAJAONGKIR_API_KEY;
}

export function getRajaOngkirOriginId(): string | undefined {
  return process.env.RAJAONGKIR_ORIGIN_ID;
}

export function getMidtransServerKey(): string | undefined {
  return process.env.MIDTRANS_SERVER_KEY;
}

export function getMidtransClientKey(): string | undefined {
  return process.env.MIDTRANS_CLIENT_KEY;
}

export function isMidtransSandbox(): boolean {
  return process.env.NEXT_PUBLIC_MIDTRANS_IS_SANDBOX === "true";
}

export function getRajaOngkirBaseUrl(): string {
  return process.env.RAJAONGKIR_BASE_URL ?? "https://rajaongkir.komerce.id/api/v1";
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function getResendApiKey(): string | undefined {
  return process.env.RESEND_API_KEY;
}

export function getCloudinaryApiKey(): string | undefined {
  return process.env.CLOUDINARY_API_KEY;
}

export function getCloudinaryApiSecret(): string | undefined {
  return process.env.CLOUDINARY_API_SECRET;
}

export function getCronSecret(): string | undefined {
  return process.env.CRON_SECRET;
}

export function getIdempotencySalt(): string | undefined {
  return process.env.IDEMPOTENCY_SALT ?? process.env.AUTH_SECRET;
}