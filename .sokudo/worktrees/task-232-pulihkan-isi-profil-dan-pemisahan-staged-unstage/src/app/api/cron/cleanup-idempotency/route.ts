import { NextRequest, NextResponse } from "next/server";
import { cleanupExpiredIdempotencyKeys } from "@/lib/idempotency-service";
import { createLogger } from "@/lib/logger";
import { getCronSecret } from "@/lib/env";

const logger = createLogger("cron/cleanup-idempotency");

export async function GET(request: NextRequest) {
  const secret = getCronSecret();
  if (!secret) {
    logger.error("CRON_SECRET belum di-set di env — cron cleanup-idempotency nonaktif.");
    return NextResponse.json({ error: "Cron tidak dikonfigurasi." }, { status: 500 });
  }

  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let deletedTotal = 0;
  let batches = 0;
  for (;;) {
    const { deleted } = await cleanupExpiredIdempotencyKeys(1000);
    deletedTotal += deleted;
    batches += 1;
    if (deleted === 0) break;
  }

  logger.info("cron/cleanup-idempotency selesai", { deletedTotal, batches });
  return NextResponse.json({ deleted: deletedTotal, batches });
}
