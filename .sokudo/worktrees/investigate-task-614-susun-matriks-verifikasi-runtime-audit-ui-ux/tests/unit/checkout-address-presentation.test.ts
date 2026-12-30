import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CartResponse } from "@/lib/api-types";
import type { AddressDTO } from "@/lib/address-service";
import type { DestinationResult } from "@/components/profile/AddressForm";

type NativeProps = Record<string, unknown> & {
  children?: ReactNode;
  id?: string;
  type?: string;
  value?: string;
  htmlFor?: string;
  required?: boolean;
  pattern?: string;
  onChange?: (event: { target: { value: string } }) => void;
  onClick?: () => void;
  onSubmit?: () => void;
};

const harness = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
  effects: [] as Array<() => void | (() => void)>,
  elements: [] as Array<{ type: string; props: NativeProps }>,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: (effect: () => void | (() => void)) => {
      harness.effects.push(effect);
    },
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
  useSession: () => ({ status: "authenticated" }),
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

import CheckoutPage from "@/app/(storefront)/checkout/page";

const longRecipient = "Nama Penerima Checkout Yang Sangat Panjang Untuk Membuktikan Isi Tetap Utuh Saat Ruang Menyempit";
const longAddress = "Jalan dengan nama sangat panjang, Blok C Nomor 128, RT 012 RW 034, dekat bangunan penanda yang juga memiliki nama panjang";

const savedAddress: AddressDTO = {
  id: "address-long",
  label: "Alamat keluarga dengan label yang sangat panjang untuk tampilan checkout mobile",
  recipientName: longRecipient,
  recipientPhone: "081234567890",
  detailAddress: longAddress,
  destinationId: "46720",
  provinceCity: "KOTA MALANG, Jawa Timur",
  provinceName: "Jawa Timur",
  cityName: "KOTA MALANG",
  districtName: "BLIMBING",
  postalCode: "65126",
  isDefault: true,
  createdAt: "2026-10-03T00:00:00.000Z",
  updatedAt: "2026-10-03T00:00:00.000Z",
};

const destination: DestinationResult = {
  id: 771234,
  label: "Kecamatan Dengan Nama Sangat Panjang, Kota Dengan Nama Sangat Panjang, Provinsi Dengan Nama Sangat Panjang 65126",
  province_name: "Provinsi Dengan Nama Sangat Panjang",
  city_name: "Kota Dengan Nama Sangat Panjang",
  district_name: "Kecamatan Dengan Nama Sangat Panjang",
  subdistrict_name: "Kelurahan Uji",
  zip_code: "65126",
};

const cart: CartResponse = {
  items: [{
    id: "cart-1",
    parfumId: "parfum-1",
    parfumName: "Afnan 9PM",
    parfumPrice: 500_000,
    parfumImage: null,
    parfumEmoji: "",
    parfumSlug: "afnan-9pm",
    parfumWeightGram: 100,
    quantity: 1,
    inventoryKind: "LEGACY",
    variantId: null,
    variantIdSnapshot: null,
    variantVolumeMl: null,
    variantLabel: null,
  }],
  subtotal: 500_000,
  totalItems: 1,
  totalWeightGram: 100,
};

function seedCheckoutState() {
  harness.states = [
    cart,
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
    [savedAddress],
    "ready",
    "",
    "new",
    null,
    "jne",
    [{ name: "JNE", code: "jne", service: "REG", description: "Reguler", cost: 12_000, etd: "2-3 hari" }],
    false,
    "REG",
  ];
}

function renderCheckout() {
  harness.cursor = 0;
  harness.effects = [];
  harness.elements = [];
  return renderToStaticMarkup(createElement(CheckoutPage));
}

function element(type: string, predicate: (props: NativeProps) => boolean) {
  const match = harness.elements.find((item) => item.type === type && predicate(item.props));
  expect(match, `expected ${type} element`).toBeDefined();
  return match!.props;
}

function buttonNamed(name: string) {
  return element("button", (props) => props.children === name);
}

beforeEach(() => {
  vi.useFakeTimers();
  seedCheckoutState();
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify({ results: [destination] }), { status: 200 }),
  ));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("presentasi alamat checkout", () => {
  it("mempertahankan kontrak input, pilihan alamat tersimpan, dan isi panjang saat rerender", () => {
    let markup = renderCheckout();

    expect(markup).toContain('<label for="recipient-name"');
    expect(markup).toContain('<label for="recipient-phone"');
    expect(markup).toContain('<label for="full-address"');
    expect(markup).toContain('<label for="dest-search"');

    const recipientName = element("input", (props) => props.id === "recipient-name");
    const recipientPhone = element("input", (props) => props.id === "recipient-phone");
    const fullAddress = element("textarea", (props) => props.id === "full-address");
    expect(recipientName).toMatchObject({ type: "text", required: true });
    expect(recipientPhone).toMatchObject({
      type: "tel",
      required: true,
      pattern: "^(\\+62|62|0)8[1-9][0-9]{6,10}$",
    });
    expect(fullAddress.required).toBe(true);

    recipientName.onChange?.({ target: { value: longRecipient } });
    fullAddress.onChange?.({ target: { value: longAddress } });
    markup = renderCheckout();
    expect(markup).toContain(`value="${longRecipient}"`);
    expect(markup).toContain(longAddress);

    const savedSelect = element("select", (props) => props.id === "saved-address");
    savedSelect.onChange?.({ target: { value: savedAddress.id } });
    markup = renderCheckout();
    expect(markup).toContain(longRecipient);
    expect(markup).toContain(longAddress);
    expect(markup).toContain(savedAddress.districtName);
    expect(markup).not.toContain('id="recipient-name"');

    element("select", (props) => props.id === "saved-address").onChange?.({ target: { value: "new" } });
    markup = renderCheckout();
    expect(markup).toContain('id="recipient-name"');
    expect(harness.states[15]).toBeNull();
    expect(harness.states[17]).toEqual([]);
    expect(harness.states[19]).toBe("");
  });

  it("mencari dan memilih tujuan asli tanpa mensubmit form serta mengisi lokasi checkout", async () => {
    renderCheckout();
    const searchInput = element("input", (props) => props.id === "dest-search");
    const longQuery = "Kecamatan dengan nama pencarian panjang";

    searchInput.onChange?.({ target: { value: longQuery } });
    expect(harness.states[20]).toBe(longQuery);
    expect(harness.states[15]).toBeNull();
    expect(harness.states[17]).toEqual([]);
    expect(harness.states[19]).toBe("");

    renderCheckout();
    const disposeSearch = harness.effects.at(-1)?.();
    await vi.advanceTimersByTimeAsync(400);
    expect(fetch).toHaveBeenCalledWith(
      `/api/shipping/search?q=${encodeURIComponent(longQuery)}`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    let markup = renderCheckout();
    expect(markup).toContain(destination.label);
    const renderedDestination = (harness.states[21] as DestinationResult[])[0];
    const resultButton = buttonNamed(destination.label);
    expect(resultButton.type).toBe("button");
    const submitForm = vi.fn();

    resultButton.onClick?.();
    if (!resultButton.type || resultButton.type === "submit") submitForm();

    expect(submitForm).not.toHaveBeenCalled();
    expect(harness.states[15]).toBe(renderedDestination);
    expect(harness.states[7]).toBe(destination.province_name);
    expect(harness.states[8]).toBe(destination.city_name);
    expect(harness.states[9]).toBe(destination.district_name);
    expect(harness.states[10]).toBe(destination.zip_code);

    markup = renderCheckout();
    expect(element("input", (props) => props.id === "dest-search").value).toBe(destination.label);
    expect(markup).toContain(`Tujuan: ${destination.label}`);
    expect(markup).toContain("100 g");
    disposeSearch?.();
  });
});
