import { describe, it, expect, afterEach, vi } from "vitest";
import { buildSnapItems, createSnapToken } from "@/lib/midtrans-service";

const CUSTOMER = { first_name: "Uji", email: "uji@testing.local", phone: "0811" };

function stubSnapFetch() {
  const seen: { url: unknown; init?: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: unknown, init?: RequestInit) => {
      seen.push({ url, init });
      return new Response(JSON.stringify({ token: "tok-1", redirect_url: "https://snap/1" }), {
        status: 200,
      });
    })
  );
  return seen;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("createSnapToken guard Σ item_details = gross_amount", () => {
  it("COCOK: parfum + ongkir > 0 memanggil fetch sekali dengan jumlah tepat", async () => {
    vi.stubEnv("MIDTRANS_SERVER_KEY", "dummy-key");
    const seen = stubSnapFetch();
    const items = buildSnapItems({
      items: [{ id: "p1", parfumId: "p1", parfumName: "Afnan", priceAtOrder: 100000, quantity: 2 }],
      shippingCost: 15000,
      courier: "jne",
      service: "reg",
    });
    const gross = 215000;
    const out = await createSnapToken("ord-1", gross, items, CUSTOMER);
    expect(out).toEqual({ token: "tok-1", redirect_url: "https://snap/1" });
    expect(seen).toHaveLength(1);
    const body = JSON.parse(String(seen[0].init?.body));
    const sum = body.item_details.reduce((s: number, it: { price: number; quantity: number }) => s + it.price * it.quantity, 0);
    expect(sum).toBe(gross);
    expect(body.item_details.some((it: { id: string }) => it.id === "SHIPPING")).toBe(true);
    expect(body.item_details.at(-1).name).toContain("Ongkos Kirim");
  });

  it("TIDAK COCOK: melempar error spesifik dan fetch tidak terpanggil", async () => {
    vi.stubEnv("MIDTRANS_SERVER_KEY", "dummy-key");
    const seen = stubSnapFetch();
    const items = buildSnapItems({
      items: [{ id: "p1", parfumId: "p1", parfumName: "Afnan", priceAtOrder: 100000, quantity: 2 }],
      shippingCost: 15000,
      courier: "jne",
      service: "reg",
    });
    await expect(createSnapToken("ord-2", 1, items, CUSTOMER)).rejects.toThrow(
      "createSnapToken: Σ item_details (215000) != gross_amount (1)"
    );
    expect(seen).toHaveLength(0);
  });

  it("ongkir 0: tanpa baris ongkir dan jumlah tetap cocok", async () => {
    vi.stubEnv("MIDTRANS_SERVER_KEY", "dummy-key");
    const seen = stubSnapFetch();
    const items = buildSnapItems({
      items: [{ id: "p1", parfumId: "p1", parfumName: "Afnan", priceAtOrder: 50000, quantity: 1 }],
      shippingCost: 0,
    });
    expect(items.some((it) => it.id === "SHIPPING")).toBe(false);
    await createSnapToken("ord-3", 50000, items, CUSTOMER);
    expect(seen).toHaveLength(1);
  });

  it("nama baris ongkir dipotong maksimal 50 karakter", () => {
    const items = buildSnapItems({
      items: [{ id: "p1", parfumId: "p1", parfumName: "A", priceAtOrder: 1000, quantity: 1 }],
      shippingCost: 9000,
      courier: "kurir-dengan-nama-sangat-panjang-sekali",
      service: "layanan-juga-sangat-panjang-sekali-banget",
    });
    const ship = items.at(-1)!;
    expect(ship.id).toBe("SHIPPING");
    expect(ship.name.length).toBeLessThanOrEqual(50);
  });
});
