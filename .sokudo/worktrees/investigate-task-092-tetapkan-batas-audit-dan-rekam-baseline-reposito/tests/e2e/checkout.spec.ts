import { test, expect, type Page } from "@playwright/test";
import { resetRateLimit } from "./helpers/reset-rate-limit";


const PASSWORD = "E2E-password-123";
const EMAIL = `e2e-checkout-${Date.now()}@testing.local`;

const DEST_RESULTS = [
  {
    id: 123,
    label: "Cicendo, Bandung",
    province_name: "Jawa Barat",
    city_name: "Bandung",
    district_name: "Cicendo",
    subdistrict_name: "Cicendo",
    zip_code: "40171",
  },
];

const COST_RESULTS = [
  { name: "JNE", code: "jne", service: "REG", description: "Reguler", cost: 9000, etd: "2-3" },
  { name: "JNE", code: "jne", service: "YES", description: "Yakin Esok Sampai", cost: 9000, etd: "1" },
  { name: "JNE", code: "jne", service: "OKE", description: "Ongkos Kirim Ekonomis", cost: 15000, etd: "1" },
];

async function registerAndLogin(page: Page) {
  await page.goto("/register");
  await page.fill("#register-name", "E2E Checkout");
  await page.fill("#register-email", EMAIL);
  await page.fill("#register-password", PASSWORD);
  await page.fill("#register-confirm", PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("status")).toContainText("Pendaftaran diterima");

  await page.goto("/login");
  await page.fill("#login-email", EMAIL);
  await page.fill("#login-password", PASSWORD);
  await page.getByRole("button", { name: "Masuk dengan Email" }).click();
  await page.waitForURL((url) => url.pathname === "/");
}

async function addOneToCart(page: Page) {
  await page.goto("/parfum");
  const firstProduct = page.locator('a[href^="/parfum/"]').first();
  await expect(firstProduct).toBeVisible();
  await page.goto((await firstProduct.getAttribute("href")) ?? "/parfum");
  const addButton = page.getByRole("button", { name: "+ Keranjang" });
  await expect(addButton).toBeVisible();
  await addButton.click();
  await expect(page.getByRole("button", { name: "Ditambahkan!" })).toBeVisible();
}

async function mockShipping(page: Page) {
  await page.route("**/api/shipping/search**", async (route) => {
    await route.fulfill({ status: 200, json: { results: DEST_RESULTS } });
  });
  await page.route("**/api/shipping/cost", async (route) => {
    await route.fulfill({ status: 200, json: { results: COST_RESULTS } });
  });
}

async function fillAddress(page: Page) {
  await page.fill("#recipient-name", "E2E Checkout");
  await page.fill("#recipient-phone", "081234567890");
  await page.fill("#full-address", "Jl. E2E Testing No. 123, RT 01 RW 02");
  await page.fill("#province-name", "Jawa Barat");
  await page.fill("#city-name", "Bandung");
  await page.fill("#district-name", "Cicendo");
  await page.fill("#postal-code", "40171");
}

test.describe.serial("checkout service radio + payment methods", () => {
  test.beforeEach(async () => {
    await resetRateLimit();
  });

  test("radio REG/OKE/YES tampil + tie 9000/9000 dimenangkan etd terkecil", async ({ page }) => {
    await registerAndLogin(page);
    await addOneToCart(page);
    await mockShipping(page);

    await page.goto("/checkout");
    await fillAddress(page);

    await page.fill("#dest-search", "Cicendo");
    await page.getByRole("button", { name: /Cicendo, Bandung/ }).click();

    const reg = page.getByRole("radio", { name: /REG.*9\.000.*2-3/ });
    const yes = page.getByRole("radio", { name: /YES.*9\.000.*\b1\b/ });
    const oke = page.getByRole("radio", { name: /OKE.*15\.000/ });
    await expect(reg).toBeVisible();
    await expect(yes).toBeVisible();
    await expect(oke).toBeVisible();

    await expect(yes).toBeChecked();
    await expect(reg).not.toBeChecked();
  });

  test("Midtrans satu-satunya metode online; payload kirim field terverifikasi", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#login-email", EMAIL);
    await page.fill("#login-password", PASSWORD);
    await page.getByRole("button", { name: "Masuk dengan Email" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    await mockShipping(page);

    await page.goto("/checkout");
    await fillAddress(page);
    await page.fill("#dest-search", "Cicendo");
    await page.getByRole("button", { name: /Cicendo, Bandung/ }).click();
    await expect(page.getByRole("radio", { name: /YES/ })).toBeChecked();

    await expect(page.getByText("Midtrans (otomatis)")).toBeVisible();
    await expect(page.getByRole("radio", { name: /Cash/ })).toHaveCount(0);
    await expect(page.getByLabel("Cash / manual via WhatsApp")).toHaveCount(0);

    const orderRequest = page.waitForRequest("**/api/orders");
    await page.getByRole("button", { name: "Buat Pesanan" }).first().click();
    const req = await orderRequest;
    const payload = req.postDataJSON() as Record<string, unknown>;
    expect(payload.paymentMethod).toBe("midtrans");
    expect(payload.destinationId).toBe("123");
    expect(payload.courier).toBe("jne");
    expect(payload.service).toBe("YES");
    expect(payload.shippingCost).toBe(9000);
    expect(payload).not.toHaveProperty("weightGrams");
  });
});
