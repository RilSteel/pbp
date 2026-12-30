import { createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartResponse } from "@/lib/api-types";

type NativeProps = Record<string, unknown> & {
  children?: ReactNode;
  type?: string;
  form?: string;
  id?: string;
  disabled?: boolean;
  "aria-busy"?: boolean | string;
  "aria-label"?: string;
  "aria-hidden"?: boolean | string;
};

const harness = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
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
vi.mock("@/components/profile/AddressForm", () => ({
  AddressDestinationSearch: () => null,
  checkoutAddressSelection: () => ({ address: null }),
  checkoutAddressFieldsFromSaved: () => null,
  defaultCheckoutAddress: () => null,
  destinationFromAddress: () => null,
}));

import CheckoutPage from "@/app/(storefront)/checkout/page";

const shippingOption = {
  name: "Jalur Nugraha Ekakurir",
  code: "jne",
  service: "REG",
  description: "Reguler",
  cost: 123_456,
  etd: "2-3 hari",
};

const cart: CartResponse = {
  items: [
    {
      id: "cart-1",
      parfumId: "parfum-1",
      parfumName: "Afnan 9PM",
      parfumPrice: 9_876_543_210,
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
    },
  ],
  subtotal: 9_876_543_210,
  totalItems: 1,
  totalWeightGram: 100,
};

function seedCheckoutState(nextCart: CartResponse = cart) {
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
    { id: "dest-1", label: "Cicendo, Bandung" },
    "jne",
    [shippingOption],
    false,
    shippingOption.service,
  ];
}

function renderCheckout() {
  harness.cursor = 0;
  harness.elements = [];
  return renderToStaticMarkup(createElement(CheckoutPage));
}

function checkoutSubmitButtons() {
  return harness.elements.filter(
    (element) => element.type === "button"
      && element.props.type === "submit"
      && element.props.form === "checkout-form",
  );
}

function nodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (!isValidElement<NativeProps>(node) || node.props["aria-hidden"] === true) return "";
  return nodeText(node.props.children);
}

function accessibleName(props: NativeProps) {
  return props["aria-label"] ?? nodeText(props.children);
}

beforeEach(() => {
  vi.clearAllMocks();
  seedCheckoutState();
});

describe("submit CTA checkout", () => {
  it("mengaitkan kedua CTA ke form checkout dan mempertahankan nama idle", () => {
    renderCheckout();

    const forms = harness.elements.filter(
      (element) => element.type === "form" && element.props.id === "checkout-form",
    );
    const buttons = checkoutSubmitButtons();

    expect(forms).toHaveLength(1);
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.props).toMatchObject({
        type: "submit",
        form: "checkout-form",
        disabled: false,
        "aria-busy": false,
      });
      expect(accessibleName(button.props)).toBe("Buat Pesanan");
    }
  });

  it("menonaktifkan kedua CTA saat layanan Midtrans belum siap atau paket overweight", () => {
    harness.states[17] = [];
    harness.states[19] = "";
    renderCheckout();

    expect(checkoutSubmitButtons()).toHaveLength(2);
    expect(checkoutSubmitButtons().every((button) => button.props.disabled === true)).toBe(true);

    seedCheckoutState({ ...cart, totalWeightGram: 50_001 });
    renderCheckout();

    expect(checkoutSubmitButtons()).toHaveLength(2);
    expect(checkoutSubmitButtons().every((button) => button.props.disabled === true)).toBe(true);
  });

  it("memberi kedua CTA native loading dan nama aksesibel saat submit berlangsung", () => {
    harness.states[2] = true;
    renderCheckout();

    const buttons = checkoutSubmitButtons();
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.props.disabled).toBe(true);
      expect(button.props["aria-busy"]).toBe(true);
      expect(accessibleName(button.props)).toBe("Memproses pesanan");
    }
  });

  it("merender nilai grand total panjang secara utuh pada ringkasan dan sticky CTA", () => {
    const markup = renderCheckout();
    const renderedTotal = "Rp 9.876.666.666";

    expect(markup.split(renderedTotal)).toHaveLength(3);
  });
});
