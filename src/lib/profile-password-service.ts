import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export class PasswordChangeError extends Error {
  constructor(message: string, readonly status: 400 | 401 | 409) {
    super(message);
    this.name = "PasswordChangeError";
  }
}

export async function changeOwnPassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, sessionVersion: true },
  });
  if (!user) {
    throw new PasswordChangeError("Akun tidak ditemukan. Silakan masuk kembali.", 401);
  }
  if (!user.passwordHash) {
    throw new PasswordChangeError(
      "Akun ini belum memiliki password. Password tidak dapat diubah melalui fitur ini.", 400,
    );
  }
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    throw new PasswordChangeError("Password lama salah.", 400);
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  const updated = await prisma.user.updateMany({
    where: { id: userId, passwordHash: user.passwordHash, sessionVersion: user.sessionVersion },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  if (updated.count !== 1) {
    throw new PasswordChangeError("Password telah berubah. Silakan masuk kembali dan coba lagi.", 409);
  }
}
