/* eslint-disable @typescript-eslint/no-require-imports -- script utilitas standalone CommonJS, bukan modul aplikasi */
const { execSync } = require("node:child_process");

if (!process.env.DIRECT_URL) {
  console.log(
    "[postinstall] DIRECT_URL tidak diset — `prisma generate` dilewati. " +
      "Jalankan `npm run db:generate` setelah mengisi .env."
  );
  process.exit(0);
}

execSync("prisma generate", { stdio: "inherit" });
