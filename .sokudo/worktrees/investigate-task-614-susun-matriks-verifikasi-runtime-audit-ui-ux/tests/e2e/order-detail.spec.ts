import { test, expect, type Page } from "@playwright/test";
import { resetRateLimit } from "./helpers/reset-rate-limit";


const PASSWORD = "E2E-password-123";

async function registerAndLogin(page: Page, email: string) {
  await page.goto("/register");
  await page.fill("#register-name", "E2E OrderDetail");
  await page.fill("#register-email", email);
  await page.fill("#register-password", PASSWORD);
  await page.fill("#register-confirm", PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("status")).toContainText("Pendaftaran diterima");

  await page.goto("/login");
  await page.fill("#login-email", email);
  await page.fill("#login-password", PASSWORD);
  await page.getByRole("button", { name: "Masuk dengan Email" }).click();
  await page.waitForURL((url) => url.pathname === "/");
}

async function addOneToCart(page: Page) {
  await page.goto("/parfum");
  const firstProduct = page.locator('a[href^="/parfum/"]').first();
  await expect(firstProduct).toBeVisible();
  await page.goto((await firstProduct.getAttribute("href")) ?? "/parfum");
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
}

test.describe.serial("order-detail midtrans", () => {
  test.beforeEach(async () => {
    await resetRateLimit();
  });

  test("midtrans: Bayar POST Idempotency-Key + query Snap dibersihkan", async ({
    page,
  }) => {
    const email = `e2e-orderdetail-mid-${Date.now()}@testing.local`;
    await registerAndLogin(page, email);
    await addOneToCart(page);

    const orderRes = await page.request.post("/api/orders", {
      headers: { "Idempotency-Key": crypto.randomUUID() },
      data: {
        recipientName: "E2E OrderDetail",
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

    await expect(page.getByRole("button", { name: "Bayar via Midtrans" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Konfirmasi via WhatsApp" })).toHaveCount(0);
    await expect(page.getByText(/Memeriksa status otomatis/)).toBeVisible();

    const orderUrl = new URL(page.url());
    let payMethod = "";
    let payKey = "";
    await page.route("**/api/payment/midtrans/checkout", async (route) => {
      payMethod = route.request().method();
      payKey = (await route.request().headerValue("idempotency-key")) ?? "";
      await route.fulfill({
        status: 200,
        json: {
          snapToken: "e2e-snap-token",
          redirectUrl: `${orderUrl.origin}/orders/${orderId}?order_id=${orderId}&status_code=200&transaction_status=settlement`,
          orderId,
        },
      });
    });

    await page.getByRole("button", { name: "Bayar via Midtrans" }).click();
    await page.waitForURL((url) => {
      const hasSnap =
        url.searchParams.has("order_id") ||
        url.searchParams.has("status_code") ||
        url.searchParams.has("transaction_status");
      return url.pathname === `/orders/${orderId}` && !hasSnap;
    });

    expect(payMethod).toBe("POST");
    expect(payKey.length).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { name: "Detail Pesanan" })).toBeVisible();
  });
});
