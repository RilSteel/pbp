import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetDb } from "../helpers/db";

type ImportResult = { code: number | null; stdout: string; stderr: string };

function runImporter(
  fixturePath: string,
  appOrigin: string,
  testDatabaseUrl: string,
): Promise<ImportResult> {
  const child = spawn(
    process.execPath,
    [
      resolve(process.cwd(), "../../../node_modules/tsx/dist/cli.mjs"),
      "prisma/import-generic.ts",
      fixturePath,
      appOrigin,
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL: testDatabaseUrl,
        DOTENV_CONFIG_PATH: "/dev/null",
        IMPORT_ADMIN_COOKIE: "session-for-test-only",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", chunk => { stdout += chunk; });
  child.stderr.on("data", chunk => { stderr += chunk; });

  return new Promise((resolveResult, reject) => {
    child.once("error", reject);
    child.once("close", code => resolveResult({ code, stdout, stderr }));
  });
}

describe("import-generic: committed data survives invalidation failure and retry", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns failure after a committed create, then retries invalidation on an all-skipped replay", async () => {
    const testDatabaseUrl = process.env.DATABASE_URL ?? "";
    expect(testDatabaseUrl).toContain("fhreiz_test");

    const token = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    const brandName = `Fixture Brand ${token}`;
    const parfumName = `Fixture Parfum ${token}`;
    const noteLabel = `Fixture Note ${token}`;
    const accordName = `Fixture Accord ${token}`;
    const slug = parfumName.toLowerCase().replaceAll(" ", "-");
    const tempDir = await mkdtemp(join(tmpdir(), "task187-cache-retry-"));
    const fixturePath = join(tempDir, "fixture.json");
    await writeFile(fixturePath, JSON.stringify([
      {
        name: parfumName,
        brand: brandName,
        gender: "UNISEX",
        notes: { top: [noteLabel], middle: [], base: [] },
        accords: [accordName],
      },
    ]));

    const requests: { method: string; pathname: string; origin: string | null; cookie: string | null; body: string }[] = [];
    let firstRequestState: { stock: number; openingBalances: number } | null = null;
    const server = createServer(async (request, response) => {
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(Buffer.from(chunk));
      requests.push({
        method: request.method ?? "",
        pathname: new URL(request.url ?? "/", "http://127.0.0.1").pathname,
        origin: request.headers.origin ?? null,
        cookie: request.headers.cookie ?? null,
        body: Buffer.concat(chunks).toString("utf8"),
      });

      const parfum = await prisma.parfum.findUnique({ where: { slug } });
      if (requests.length === 1 && parfum) {
        firstRequestState = {
          stock: parfum.stock,
          openingBalances: await prisma.stockMovement.count({
            where: { parfumId: parfum.id, type: "OPENING_BALANCE" },
          }),
        };
      }

      response.setHeader("Content-Type", "application/json");
      if (requests.length === 1) {
        response.statusCode = 503;
        response.end(JSON.stringify({ error: "simulated transient failure" }));
        return;
      }

      response.statusCode = 200;
      response.end(JSON.stringify({ revalidated: true }));
    });

    try {
      await new Promise<void>(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Alamat server fixture tidak tersedia");
      const appOrigin = `http://127.0.0.1:${address.port}`;

      const first = await runImporter(fixturePath, appOrigin, testDatabaseUrl);
      expect(first.code).toBe(1);
      expect(first.stdout).toContain("parfum dibuat=1, skipped=0, failed=0");
      expect(first.stderr).toContain("Invalidasi katalog gagal (HTTP 503)");
      expect(first.stderr).toContain("data committed tidak dibatalkan");
      expect(firstRequestState).toEqual({ stock: 10, openingBalances: 1 });
      const committedParfum = await prisma.parfum.findUniqueOrThrow({ where: { slug } });
      expect(await prisma.parfum.count({ where: { slug } })).toBe(1);
      expect(await prisma.stockMovement.count({
        where: { parfumId: committedParfum.id, type: "OPENING_BALANCE" },
      })).toBe(1);

      const second = await runImporter(fixturePath, appOrigin, testDatabaseUrl);
      expect(second.code).toBe(0);
      expect(second.stdout).toContain("parfum dibuat=0, skipped=1, failed=0");
      expect(second.stdout).toContain("Invalidasi katalog berhasil");
      expect(requests).toHaveLength(2);
      expect(requests).toEqual([
        {
          method: "POST",
          pathname: "/api/admin/catalog/revalidate",
          origin: appOrigin,
          cookie: "session-for-test-only",
          body: "{}",
        },
        {
          method: "POST",
          pathname: "/api/admin/catalog/revalidate",
          origin: appOrigin,
          cookie: "session-for-test-only",
          body: "{}",
        },
      ]);
      expect(await prisma.parfum.count({ where: { slug } })).toBe(1);
      expect(await prisma.stockMovement.count({
        where: { parfumId: committedParfum.id, type: "OPENING_BALANCE" },
      })).toBe(1);
      expect(await prisma.brand.count({ where: { name: brandName } })).toBe(1);
      expect(await prisma.note.count({ where: { label: noteLabel } })).toBe(1);
      expect(await prisma.accordTag.count({ where: { name: accordName } })).toBe(1);
    } finally {
      await new Promise<void>((resolveClose, reject) => {
        server.close(error => error ? reject(error) : resolveClose());
      });
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});
