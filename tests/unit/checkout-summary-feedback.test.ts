import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartResponse } from "@/lib/api-types";

type SessionStatus = "authenticated" | "loading" | "unauthenticated";

type NativeProps = Record<string, unknown> & {
  children?: ReactNode;
  href?: string;
  role?: string;
  "aria-busy"?: boolean | string;
};

const harness = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
  sessionStatus: "authenticated" as SessionStatus,
  elements: [] as Array<{ type: string; props: NativeProps }>,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: () => undefined,
    useState: <T,>(initial: T | (() => T)) => {
      const index = harness.cursor++;
      if (!(index in harness.states)) {
        harness.states[index] = typeof initial === "function"
          ? (initial as () => T)()
          : initial;
      }
      const setValue = (next: T | ((current: T) => T)) => {
        harness.states[index] = typeof next === "function"
          ? (next as (current: T) => T)(harness.states[index] as T)
          : next;
      };
      return [harness.states[index] as T, setValue] as const;
    },
  };
});

function recordElement(type: unknown, props: unknown) {
  if (typeof type === "string") {
    harness.elements.push({ type, props: props as NativeProps });
  }
}

vi.mock("react/jsx-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-runtime")>();
  const capture: typeof actual.jsx = (type, props, key) => {
    recordElement(type, props);
    return actual.jsx(type, props, key);
  };
  return { ...actual, jsx: capture, jsxs: capture };
});

vi.mock("react/jsx-dev-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-dev-runtime")>();
  const capture: typeof actual.jsxDEV = (type, props, key, isStaticChildren, source, self) => {
    recordElement(type, props);
    return actual.jsxDEV(type, props, key, isStaticChildren, source, self);
  };
  return { ...actual, jsxDEV: capture };
});

vi.mock("next-auth/react", () => ({
  useSession: () => ({ status: harness.sessionStatus }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children?: ReactNode; href: string }) =>
    createElement("a", { href, ...props }, children),
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("lucide-react", () => ({ ArrowLeft: () => null, ShoppingCart: () => null }));
vi.mock("@/lib/cloudinary", () => ({ cldUrl: (value: string) => value }));
vi.mock("@/lib/format", () => ({ isSafeImageSrc: () => false }));
vi.mock("@/components/profile/AddressForm", () => ({
  AddressDestinationSearch: () => null,
  checkoutAddressSelection: () => ({ address: null }),
  checkoutAddressFieldsFromSaved: () => null,
  defaultCheckoutAddress: () => null,
  destinationFromAddress: () => null,
}));
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, ...props }: { children?: ReactNode }) =>
    createElement("button", props, children),
}));

import CheckoutPage from "@/app/(storefront)/checkout/page";

const longParfumName = "Afnan Supremacy Collector Edition Extrait de Parfum dengan Nama Produk Sangat Panjang";

const cart: CartResponse = {
  items: [
    {
      id: "cart-long-name",
      parfumId: "parfum-long-name",
      parfumName: longParfumName,
      parfumPrice: 123_456,
      parfumImage: null,
      parfumEmoji: "",
      parfumSlug: "afnan-supremacy-collector-edition",
      parfumWeightGram: 100,
      quantity: 2,
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    },
    {
      id: "cart-no-price",
      parfumId: "parfum-no-price",
      parfumName: "Parfum Tanpa Harga",
      parfumPrice: null,
      parfumImage: null,
      parfumEmoji: "",
      parfumSlug: "parfum-tanpa-harga",
      parfumWeightGram: 100,
      quantity: 3,
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    },
  ],
  subtotal: 246_912,
  totalItems: 5,
  totalWeightGram: 500,
};

const shippingOption = {
  name: "Jalur Nugraha Ekakurir",
  code: "jne",
  service: "REG",
  description: "Reguler",
  cost: 25_500,
  etd: "2-3 hari",
};

function seedCheckoutState(nextCart: CartResponse | null = cart) {
  harness.states = [
    nextCart,
    false,
    false,
    null,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    [],
    "ready",
    "",
    "new",
    null,
    "jne",
    [],
    false,
    "",
  ];
}

function renderCheckout() {
  harness.cursor = 0;
  harness.elements = [];
  return renderToStaticMarkup(createElement(CheckoutPage));
}

function elements(type: string, predicate: (props: NativeProps) => boolean) {
  return harness.elements.filter((item) => item.type === type && predicate(item.props));
}

beforeEach(() => {
  vi.clearAllMocks();
  harness.sessionStatus = "authenticated";
  seedCheckoutState();
});

describe("ringkasan dan feedback checkout", () => {
  it("merender status loading untuk auth maupun cart tanpa checkout siap", () => {
    harness.sessionStatus = "loading";
    let markup = renderCheckout();

    expect(elements("main", (props) => props.role === "status")).toHaveLength(1);
    expect(elements("main", (props) => props["aria-busy"] === true || props["aria-busy"] === "true")).toHaveLength(1);
    expect(markup).toContain("Memuat checkout");
    expect(markup).not.toContain("Ringkasan Pesanan");

    harness.sessionStatus = "authenticated";
    harness.states[1] = true;
    markup = renderCheckout();

    expect(elements("main", (props) => props.role === "status")).toHaveLength(1);
    expect(markup).not.toContain("Ringkasan Pesanan");
  });

  it("mempertahankan empty state dan tautan kembali ke keranjang", () => {
    seedCheckoutState({ ...cart, items: [], subtotal: 0, totalItems: 0, totalWeightGram: 0 });

    const markup = renderCheckout();

    expect(markup).toContain("Keranjangmu Kosong");
    expect(markup).toContain("Tambahkan parfum dulu sebelum checkout.");
    expect(markup).toContain('href="/cart"');
    expect(markup).not.toContain("Ringkasan Pesanan");
  });

  it("menampilkan isi item panjang, placeholder harga, dan total sementara tanpa ongkir", () => {
    const markup = renderCheckout();

    expect(markup).toContain(longParfumName);
    expect(markup).toContain("2x");
    expect(markup).toContain("Rp 246.912");
    expect(markup).toContain("Parfum Tanpa Harga");
    expect(markup).toContain("3x");
    expect(markup).toMatch(/Parfum Tanpa Harga[\s\S]*>-<\/p>/);
    expect(markup).toContain("Subtotal (belum termasuk ongkir)");
    expect(markup).toContain("Ongkos kirim dihitung otomatis setelah alamat dipilih");
    expect(markup).toContain("Total Sementara");
  });

  it("menggunakan ongkir terpilih untuk label Total dan grand total", () => {
    harness.states[17] = [shippingOption];
    harness.states[19] = shippingOption.service;

    const markup = renderCheckout();

    expect(markup).toContain("Rp 25.500");
    expect(markup).toContain("Rp 272.412");
    expect(markup).toContain(">Total</span>");
    expect(markup).not.toContain("Total Sementara");
    expect(markup).not.toContain("Ongkos kirim dihitung otomatis setelah alamat dipilih");
  });

  it("mempertahankan info Midtrans dan role alert hanya saat feedback ada", () => {
    let markup = renderCheckout();

    expect(markup).toContain("Midtrans (otomatis)");
    expect(markup).toContain("Dibayar via Midtrans setelah pesanan dibuat.");
    expect(markup).not.toContain("Cash / manual via WhatsApp");
    expect(elements("p", (props) => props.role === "alert")).toHaveLength(0);

    seedCheckoutState({ ...cart, totalWeightGram: 60_000 });
    harness.states[3] = "Pembayaran belum dapat diproses. Coba lagi.";
    markup = renderCheckout();

    expect(markup).toContain("Berat paket 60.000 gram melebihi batas");
    expect(markup).toContain("Pembayaran belum dapat diproses. Coba lagi.");
    expect(elements("p", (props) => props.role === "alert")).toHaveLength(2);
  });
});
