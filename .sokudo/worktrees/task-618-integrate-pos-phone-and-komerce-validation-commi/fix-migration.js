/* eslint-disable @typescript-eslint/no-require-imports -- script utilitas standalone CommonJS, bukan modul aplikasi */
require("dotenv").config();
const { execFileSync } = require("child_process");

const u = new URL(process.env.DIRECT_URL);
const env = { ...process.env, PGPASSWORD: decodeURIComponent(u.password) };

execFileSync(
  "psql",
  [
    "-h", u.hostname,
    "-p", u.port || "5432",
    "-U", decodeURIComponent(u.username),
    "-d", "postgres",
    "-c", `DELETE FROM "_prisma_migrations" WHERE migration_name = '20260721054400_add_image_url';`,
  ],
  { env, stdio: "inherit" }
);