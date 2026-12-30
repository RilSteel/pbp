import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isMidtransConfigured } from "@/lib/midtrans-service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }
  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Cuma admin yang bisa akses konfigurasi kasir." }, { status: 403 });
  }
  return NextResponse.json(
    { midtransEnabled: isMidtransConfigured() },
    { headers: { "Cache-Control": "no-store" } }
  );
}
