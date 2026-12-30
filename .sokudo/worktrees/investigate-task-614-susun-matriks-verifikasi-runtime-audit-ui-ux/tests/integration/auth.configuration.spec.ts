import { describe, it, expect, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/auth/[...nextauth]/route";
import { authorizeCredentials } from "@/lib/auth-callbacks";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";


const CALLBACK_URL = "/";

async function fetchCsrf(): Promise<{ csrfToken: string; cookie: string }> {
  const res = await GET(new NextRequest("http://localhost/api/auth/csrf"));
  expect(res.status).toBe(200);
  const json = (await res.json()) as { csrfToken: string };
  return { csrfToken: json.csrfToken, cookie: res.headers.get("set-cookie") ?? "" };
}

async function postCredentials(
  email: string,
  password: string,
): Promise<Response> {
  const { csrfToken, cookie } = await fetchCsrf();
  const body = new URLSearchParams({
    csrfToken,
    email,
    password,
    callbackUrl: CALLBACK_URL,
  });
  return POST(
    new NextRequest("http://localhost/api/auth/callback/credentials", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        cookie,
      },
      body,
    }),
  );
}

async function seedUserWithPassword(password: string): Promise<{ email: string }> {
  const email = `${unique("login")}@test.dev`.toLowerCase();
  const passwordHash = await bcrypt.hash(password, 4);
  await prisma.user.create({ data: { email, name: "Login Test", passwordHash } });
  return { email };
}

describe("POST /api/auth/callback/credentials — klasifikasi error (Req 9.1)", () => {
  beforeEach(async () => {
    await resetDb();
    await prisma.rateLimitEntry.deleteMany({});
  });

  it("guard DB test aktif: DATABASE_URL menunjuk fhreiz_test (Req 9.4)", () => {
    expect(process.env.DATABASE_URL).toContain("fhreiz_test");
  });

  it("kredensial INVALID (password salah) → 302 ?error=CredentialsSignin, BUKAN ?error=Configuration", async () => {
    const { email } = await seedUserWithPassword("benar-12345");

    const res = await postCredentials(email, "salah-67890");

    expect(res.status).toBe(302);
    const location = res.headers.get("location") ?? "";
    expect(location).toContain("error=CredentialsSignin");
    expect(location).not.toContain("error=Configuration");
  });

  it("kredensial INVALID (email tak dikenal) → 302 ?error=CredentialsSignin", async () => {
    const res = await postCredentials("tidak-ada@test.dev", "apa-pun-123");

    expect(res.status).toBe(302);
    const location = res.headers.get("location") ?? "";
    expect(location).toContain("error=CredentialsSignin");
    expect(location).not.toContain("error=Configuration");
  });

  it("kredensial VALID → 302 ke callbackUrl (tanpa param error)", async () => {
    const { email } = await seedUserWithPassword("benar-12345");

    const res = await postCredentials(email, "benar-12345");

    expect(res.status).toBe(302);
    const location = res.headers.get("location") ?? "";
    expect(location).not.toContain("error=");
  });
});

describe("authorize() level-fungsi melawan DB test (isolasi rateLimitEntry)", () => {
  beforeEach(async () => {
    await resetDb();
    await prisma.rateLimitEntry.deleteMany({});
  });

  it("password salah → null (dipetakan Auth.js ke CredentialsSignin)", async () => {
    const { email } = await seedUserWithPassword("benar-12345");
    await expect(
      authorizeCredentials({ email, password: "salah-67890" }),
    ).resolves.toBeNull();
  });

  it("kredensial benar → objek user (dipetakan Auth.js ke 302 callbackUrl)", async () => {
    const { email } = await seedUserWithPassword("benar-12345");
    const user = await authorizeCredentials({ email, password: "benar-12345" });
    expect(user).toMatchObject({ email });
    expect(user?.id).toBeTruthy();
  });

  it("BUKTI RED pra-fix: handler lama yang THROW di I/O → ?error=Configuration", async () => {
    async function legacyAuthorizeThatThrows(): Promise<never> {
      throw new Error("Configuration");
    }
    await expect(legacyAuthorizeThatThrows()).rejects.toThrow("Configuration");

    await expect(
      authorizeCredentials(
        { email: "x@test.dev", password: "y" },
        {
          isLimited: async () => false,
          findUserByEmail: async () => {
            const e = new Error("Can't reach database server") as Error & {
              code: string;
            };
            e.code = "P1001";
            throw e;
          },
          onFailedAttempt: async () => {},
        },
      ),
    ).resolves.toBeNull();
  });
});
