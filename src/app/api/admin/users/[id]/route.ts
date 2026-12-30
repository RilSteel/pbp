import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { revalidateCatalog } from "@/lib/revalidate";
import { sameOriginGuard } from "@/lib/csrf";
import { isOwnerRole } from "@/lib/roles";
import { parseBody, userRoleUpdateSchema } from "@/lib/validation";
import {
  changeUserRole,
  deleteUserByOwner,
  UserRoleError,
  UserRoleServiceError,
} from "@/lib/user-role-service";

const unauthorizedResponse = () => NextResponse.json(
  { error: "Anda tidak berwenang mengelola akun." },
  { status: 403 },
);

function serviceErrorResponse(error: unknown, action: "mengubah role" | "menghapus") {
  if (error instanceof UserRoleError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof UserRoleServiceError) {
    return NextResponse.json(
      { error: `Gagal ${action} pengguna. Coba lagi.` },
      { status: 500 },
    );
  }
  throw error;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!isOwnerRole(session.user.role)) return unauthorizedResponse();

  const { id } = await params;
  const parsed = await parseBody(request, userRoleUpdateSchema);
  if (!parsed.ok) return parsed.response;

  try {
    const user = await changeUserRole(session.user.id, id, parsed.data.role);
    revalidateCatalog();
    return NextResponse.json(user);
  } catch (error) {
    return serviceErrorResponse(error, "mengubah role");
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!isOwnerRole(session.user.role)) return unauthorizedResponse();

  const { id } = await params;
  try {
    await deleteUserByOwner(session.user.id, id);
    revalidateCatalog();
    return NextResponse.json({ message: "Pengguna berhasil dihapus." });
  } catch (error) {
    return serviceErrorResponse(error, "menghapus");
  }
}
