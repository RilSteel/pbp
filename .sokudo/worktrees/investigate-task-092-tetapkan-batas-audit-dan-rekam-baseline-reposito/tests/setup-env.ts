import { config } from "dotenv";

const explicitTestUrl = process.env.TEST_DATABASE_URL;
if (explicitTestUrl) {
  process.env.DATABASE_URL = explicitTestUrl;
} else {
  config({ path: ".env" });
  config({ path: ".env.test", override: true });
}

if (!process.env.DATABASE_URL?.includes("fhreiz_test")) {
  throw new Error(
    "Refusing to run tests: DATABASE_URL harus menunjuk ke database TEST (fhreiz_test). " +
      "Set TEST_DATABASE_URL di environment, atau buat .env.test (lihat .env.test)."
  );
}