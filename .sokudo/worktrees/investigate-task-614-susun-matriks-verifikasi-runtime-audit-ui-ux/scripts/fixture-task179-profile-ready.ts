import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const email = "task179-profile-ready@example.test";
const password = "Task179ProfileReady!2026";

async function main() {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) throw new Error("TEST_DATABASE_URL wajib diisi untuk fixture TASK-179.");

  let target: URL;
  try {
    target = new URL(connectionString);
  } catch {
    throw new Error("TEST_DATABASE_URL bukan URL PostgreSQL yang valid.");
  }
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
  if (!localHost || target.pathname !== "/fhreiz_test" || !["postgres:", "postgresql:"].includes(target.protocol)) {
    throw new Error("Fixture TASK-179 hanya boleh memakai PostgreSQL lokal bernama fhreiz_test.");
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const databases = await prisma.$queryRaw<{ databaseName: string }[]>`
      SELECT current_database() AS "databaseName"
    `;
    const databaseName = databases[0]?.databaseName;
    if (databaseName !== "fhreiz_test") throw new Error("Database aktif bukan fhreiz_test.");

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { email },
        update: { name: "Fixture Profil 179", passwordHash, role: "user" },
        create: { email, name: "Fixture Profil 179", passwordHash, role: "user" },
      });

      await tx.address.deleteMany({ where: { userId: user.id } });
      await tx.address.createMany({
        data: [
          {
            userId: user.id,
            label: "Rumah Fixture 179",
            recipientName: "Penerima Rumah 179",
            recipientPhone: "081234567179",
            detailAddress: "Jl. Fixture Rumah No. 179",
            provinceCity: "Bandung, Jawa Barat",
            provinceName: "Jawa Barat",
            cityName: "Bandung",
            districtName: "Cicendo",
            postalCode: "40171",
            isDefault: true,
          },
          {
            userId: user.id,
            label: "Kantor Fixture 179",
            recipientName: "Penerima Kantor 179",
            recipientPhone: "081234567180",
            detailAddress: "Jl. Fixture Kantor No. 180",
            provinceCity: "Bandung, Jawa Barat",
            provinceName: "Jawa Barat",
            cityName: "Bandung",
            districtName: "Coblong",
            postalCode: "40132",
            isDefault: false,
          },
        ],
      });

      const addresses = await tx.address.findMany({
        where: { userId: user.id },
        select: { label: true, isDefault: true },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      });
      if (
        addresses.length !== 2 ||
        addresses.filter((address) => address.isDefault).length !== 1 ||
        addresses[0].label !== "Rumah Fixture 179" ||
        addresses[1].label !== "Kantor Fixture 179"
      ) {
        throw new Error("Fixture TASK-179 gagal memenuhi dua alamat dengan satu alamat utama.");
      }
      return { userExists: true, addressCount: addresses.length, defaultCount: 1 };
    });
    console.log(JSON.stringify({ database: databaseName, ...result }));
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error("Fixture TASK-179 gagal; perubahan transaksi dibatalkan.");
    process.exitCode = 1;
  });
}
