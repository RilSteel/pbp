import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { z } from "zod";

export type SetOwnerArgs = { email: string; confirmed: boolean };

class SetOwnerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SetOwnerError";
  }
}

export function parseSetOwnerArgs(args: string[]): SetOwnerArgs {
  const unknownFlags = args.filter((arg) => arg.startsWith("--") && arg !== "--yes");
  const emails = args.filter((arg) => !arg.startsWith("--"));
  if (unknownFlags.length > 0 || emails.length !== 1) {
    throw new SetOwnerError("Penggunaan: npm exec tsx scripts/set-owner.ts -- <email> [--yes]");
  }

  const parsedEmail = z.string().trim().toLowerCase().email().safeParse(emails[0]);
  if (!parsedEmail.success) {
    throw new SetOwnerError("Email tidak valid.");
  }
  return { email: parsedEmail.data, confirmed: args.includes("--yes") };
}

export function databaseHost(connectionString: string): string {
  let target: URL;
  try {
    target = new URL(connectionString);
  } catch {
    throw new SetOwnerError("DATABASE_URL bukan URL PostgreSQL yang valid.");
  }
  if (!new Set(["postgres:", "postgresql:"]).has(target.protocol) || !target.hostname) {
    throw new SetOwnerError("DATABASE_URL bukan URL PostgreSQL yang valid.");
  }
  return target.host;
}

async function confirmOperation(host: string): Promise<boolean> {
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const answer = await prompt.question(`Tetapkan owner pada database ${host}? Ketik "ya" untuk lanjut: `);
    return answer.trim().toLowerCase() === "ya";
  } finally {
    prompt.close();
  }
}

async function main() {
  const args = parseSetOwnerArgs(process.argv.slice(2));
  await import("dotenv/config");
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new SetOwnerError("DATABASE_URL wajib diisi.");

  const host = databaseHost(connectionString);
  console.log(`Database host: ${host}`);
  if (!args.confirmed && !(await confirmOperation(host))) {
    console.log("Operasi dibatalkan.");
    return;
  }

  const [{ PrismaClient }, { PrismaPg }] = await Promise.all([
    import("@prisma/client"),
    import("@prisma/adapter-pg"),
  ]);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const existing = await prisma.user.findUnique({
      where: { email: args.email },
      select: { id: true, role: true },
    });
    if (!existing) throw new SetOwnerError("Akun dengan email tersebut tidak ditemukan.");
    if (existing.role.toLowerCase() === "owner") {
      console.log("Akun sudah memiliki role owner.");
      return;
    }

    await prisma.user.update({
      where: { id: existing.id },
      data: { role: "owner", sessionVersion: { increment: 1 } },
      select: { id: true },
    });
    console.log("Role owner berhasil ditetapkan.");
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof SetOwnerError ? error.message : "Gagal menetapkan owner. Periksa koneksi database.");
    process.exitCode = 1;
  });
}
