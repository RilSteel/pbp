import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { sameOriginGuard } from "@/lib/csrf";
import { createLogger } from "@/lib/logger";
import { isOwnerRole } from "@/lib/roles";
import { parseReportRange } from "@/lib/report-range";
import { buildSalesReportCsv } from "@/lib/report-csv";
import { getSalesReport, isSalesReportLimitError } from "@/lib/sales-report-service";

export const dynamic = "force-dynamic";
const logger = createLogger("api/admin/laporan/penjualan/csv");

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 403 });
  }
  if (!isOwnerRole(session.user.role)) {
    return NextResponse.json({ error: "Hanya pemilik yang dapat mengunduh laporan." }, { status: 403 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  const parsed = parseReportRange(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const report = await getSalesReport(parsed.value);
    const filename = `laporan-penjualan-${parsed.value.from}-${parsed.value.to}.csv`;
    return new NextResponse(buildSalesReportCsv(report), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (isSalesReportLimitError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    logger.error("Gagal menyiapkan CSV laporan penjualan", { error });
    return NextResponse.json({ error: "Gagal menyiapkan laporan penjualan." }, { status: 500 });
  }
}
