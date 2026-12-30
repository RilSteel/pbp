import { test, expect, type Page } from "@playwright/test";
import { resetRateLimit } from "./helpers/reset-rate-limit";


const PASSWORD = "E2E-auth-12345";
const RUN = Date.now();
const HAPPY_EMAIL = `e2e-auth-happy-${RUN}@testing.local`;
const INVALID_EMAIL = `e2e-auth-invalid-${RUN}@testing.local`;
const RATELIMIT_EMAIL = `e2e-auth-ratelimit-${RUN}@testing.local`;

async function registerViaUi(page: Page, email: string) {
  await page.goto("/register");
  await page.fill("#register-name", "E2E Auth");
  await page.fill("#register-email", email);
  await page.fill("#register-password", PASSWORD);
  await page.fill("#register-confirm", PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("status")).toContainText("Pendaftaran diterima");
}

async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.fill("#login-email", email);
  await page.fill("#login-password", password);
  await page.getByRole("button", { name: "Masuk dengan Email" }).click();
}

test.describe.serial("auth error paths", () => {
  test.beforeEach(async () => {
    await resetRateLimit();
  });

  test("register → login valid sampai beranda", async ({ page }) => {
    await registerViaUi(page, HAPPY_EMAIL);
    await loginViaUi(page, HAPPY_EMAIL, PASSWORD);

    await page.waitForURL((url) => url.pathname === "/");
    await expect(page).toHaveURL("/");
  });

  test("logout via navbar lalu sesi hilang", async ({ page }) => {
    await loginViaUi(page, HAPPY_EMAIL, PASSWORD);
    await page.waitForURL((url) => url.pathname === "/");

    await page.getByRole("button", { name: "Keluar" }).first().click();

    await expect(page.getByRole("link", { name: "Masuk" }).first()).toBeVisible({
      timeout: 15_000,
    });
    await page.goto("/login");
    await expect(page.locator("#login-email")).toBeVisible();
  });

  test("login invalid (password salah) → alert, BUKAN error=Configuration", async ({
    page,
  }) => {
    await registerViaUi(page, INVALID_EMAIL);
    await loginViaUi(page, INVALID_EMAIL, "salah-salah-999");

    await expect(
      page.getByRole("alert").filter({ hasText: "Email atau password salah" }),
    ).toContainText("Email atau password salah");
    expect(page.url()).not.toContain("error=Configuration");
    expect(page.url()).toContain("/login");
  });

  test("POST /api/auth/callback/credentials invalid → 302 error=CredentialsSignin", async ({
    request,
  }) => {
    const csrfRes = await request.get("/api/auth/csrf");
    expect(csrfRes.status()).toBe(200);
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

    const res = await request.post("/api/auth/callback/credentials", {
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
      form: {
        csrfToken,
        email: INVALID_EMAIL,
        password: "salah-salah-999",
        callbackUrl: "/",
      },
      maxRedirects: 0,
    });
    expect(res.status()).toBe(302);
    const location = res.headers()["location"] ?? "";
    expect(location).toContain("error=CredentialsSignin");
    expect(location).not.toContain("error=Configuration");
  });

  test("login rate-limited (6x gagal) → tetap CredentialsSignin, bukan Configuration/500", async ({
    request,
    page,
  }) => {
    await registerViaUi(page, RATELIMIT_EMAIL);

    const csrfRes = await request.get("/api/auth/csrf");
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

    let lastLocation = "";
    for (let i = 0; i < 6; i += 1) {
      const res = await request.post("/api/auth/callback/credentials", {
        headers: {
          "content-type": "application/x-www-form-urlencoded",
        },
        form: {
          csrfToken,
          email: RATELIMIT_EMAIL,
          password: `salah-${i}-99999`,
          callbackUrl: "/",
        },
        maxRedirects: 0,
      });
      expect(res.status()).toBe(302);
      lastLocation = res.headers()["location"] ?? "";
      expect(lastLocation).toContain("error=CredentialsSignin");
      expect(lastLocation).not.toContain("error=Configuration");
    }
    expect(lastLocation).toContain("error=CredentialsSignin");

    await loginViaUi(page, RATELIMIT_EMAIL, "salah-lagi-99999");
    await expect(
      page.getByRole("alert").filter({ hasText: "Email atau password salah" }),
    ).toContainText("Email atau password salah");
    expect(page.url()).not.toContain("error=Configuration");
  });
});
