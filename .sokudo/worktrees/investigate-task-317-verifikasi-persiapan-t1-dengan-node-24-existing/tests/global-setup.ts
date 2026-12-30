import { execSync } from "node:child_process";
import { config } from "dotenv";

export default function globalSetup() {
  const explicitTestUrl = process.env.TEST_DATABASE_URL;
if (explicitTestUrl) {
  process.env.DATABASE_URL = explicitTestUrl;
} else {
  config({ path: ".env" });
  config({ path: ".env.test", override: true });
}

const testUrl = process.env.DATABASE_URL ?? "";
if (!testUrl.includes("fhreiz_test")) {
  throw new Error(
    "Refusing to migrate: DATABASE_URL harus menunjuk ke database TEST (fhreiz_test)."
  );
}

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: testUrl, DIRECT_URL: testUrl },
    stdio: "inherit",
  });
}