import { test, expect } from "@playwright/test";
import { resetRateLimit } from "./helpers/reset-rate-limit";


const PASSWORD = "E2E-password-123";

const EMAIL = `e2e-buyer-${Date.now()}@testing.local`;

test.describe.serial("alur pembeli", () => {
  test.beforeEach(async () => {
    await resetRateLimit();
  });

  let parfumUrl = "";
  let reviewText = "";

  test("register akun baru", async ({ page }) => {
    await page.goto("/register");
    await page.fill("#register-name", "E2E Pembeli");
    await page.fill("#register-email", EMAIL);
    await page.fill("#register-password", PASSWORD);
    await page.fill("#register-confirm", PASSWORD);
    await page.getByRole("button", { name: "Daftar" }).click();

    await expect(page.getByRole("status")).toContainText("Pendaftaran diterima");
  });

  test("login credentials lalu sampai di beranda", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#login-email", EMAIL);
    await page.fill("#login-password", PASSWORD);
    await page.getByRole("button", { name: "Masuk dengan Email" }).click();

    await page.waitForURL((url) => url.pathname === "/");
    await expect(page).toHaveURL("/");
  });

  test("browse → tambah ke keranjang → checkout → order masuk", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#login-email", EMAIL);
    await page.fill("#login-password", PASSWORD);
    await page.getByRole("button", { name: "Masuk dengan Email" }).click();
    await page.waitForURL((url) => url.pathname === "/");

    await page.goto("/parfum");
    const firstProduct = page.locator('a[href^="/parfum/"]').first();
    await expect(firstProduct).toBeVisible();
    parfumUrl = await firstProduct.getAttribute("href").then((h) => h ?? "");
    expect(parfumUrl).toMatch(/^\/parfum\/.+/);

    await page.goto(parfumUrl);

    const heroCta = page.locator("#pdp-hero-cta");
    const addButton = heroCta.getByRole("button", {
      name: "+ Keranjang",
      exact: true,
    });
    await expect(addButton).toBeVisible();
    await addButton.click();
    await expect(
      heroCta.getByRole("button", { name: "Ditambahkan!", exact: true }),
    ).toBeVisible();

    const orderRes = await page.request.post("/api/orders", {
      headers: { "Idempotency-Key": crypto.randomUUID() },
      data: {
        recipientName: "E2E Pembeli",
        recipientPhone: "081234567890",
        fullAddress: "Jl. E2E Testing No. 123, RT 01 RW 02",
        provinceName: "Jawa Barat",
        cityName: "Bandung",
        districtName: "Cicendo",
        postalCode: "40171",
        paymentMethod: "midtrans",
      },
    });
    expect(orderRes.ok()).toBe(true);
    const orderId = ((await orderRes.json()) as { id: string }).id;

    await page.goto(`/orders/${orderId}`);
    await expect(page.getByText("Menunggu Pembayaran", { exact: true })).toBeVisible();
  });

  test("submit review di halaman detail parfum", async ({ page }) => {
    expect(parfumUrl).not.toBe("");
    reviewText = `Review E2E ${Date.now()}: tahan lama dan cocok dipakai di kantor.`;

    await page.goto("/login");
    await page.fill("#login-email", EMAIL);
    await page.fill("#login-password", PASSWORD);
    await page.getByRole("button", { name: "Masuk dengan Email" }).click();
    await page.waitForURL((url) => url.pathname === "/");

    await page.goto(parfumUrl);
    await page.getByRole("heading", { level: 1 }).first().waitFor();

    const composer = page.locator("#review-composer");
    await composer.scrollIntoViewIfNeeded();
    await expect(composer).toBeVisible();

    await composer.getByRole("button", { name: "Beri rating 5 bintang" }).click();

    await page.fill("#review-text", reviewText);
    await composer.getByRole("button", { name: "Kirim Review" }).click();

    await expect(page.getByText("Terima kasih! Review kamu berhasil ditambahkan.")).toBeVisible();
    await expect(page.getByText(reviewText).first()).toBeVisible();
  });
});
