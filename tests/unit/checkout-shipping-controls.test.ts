import { createElement, type FormEvent, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartResponse } from "@/lib/api-types";

type ButtonProps = {
  children?: ReactNode;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md" | "lg";
  "aria-pressed"?: boolean;
  onClick?: () => void;
};

type RadioProps = {
  type?: string;
  name?: string;
  value?: string;
  checked?: boolean;
  onChange?: () => void;
};

type FormProps = {
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
};

const mocks = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
  buttons: {} as Record<string, ButtonProps>,
  radios: {} as Record<string, RadioProps>,
  form: null as FormProps | null,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: () => undefined,
    useState: <T,>(initial: T | (() => T)) => {
      const index = mocks.cursor++;
      if (!(index in mocks.states)) {
        mocks.states[index] = typeof initial === "function"
          ? (initial as () => T)()
          : initial;
      }
      const setValue = (next: T | ((current: T) => T)) => {
        mocks.states[index] = typeof next === "function"
          ? (next as (current: T) => T)(mocks.states[index] as T)
          : next;
      };
      return [mocks.states[index] as T, setValue] as const;
    },
  };
});

vi.mock("react/jsx-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-runtime")>();
  const capture: typeof actual.jsx = (type, props, key) => {
    const renderedProps = props as Record<string, unknown>;
    if (type === "input" && renderedProps.name === "shipping-service") {
      mocks.radios[String(renderedProps.value)] = renderedProps as RadioProps;
    }
    if (type === "form") mocks.form = renderedProps as FormProps;
    return actual.jsx(type, props, key);
  };
  return { ...actual, jsx: capture, jsxs: capture };
});

vi.mock("react/jsx-dev-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-dev-runtime")>();
  const capture: typeof actual.jsxDEV = (type, props, key, isStaticChildren, source, self) => {
    const renderedProps = props as Record<string, unknown>;
    if (type === "input" && renderedProps.name === "shipping-service") {
      mocks.radios[String(renderedProps.value)] = renderedProps as RadioProps;
    }
    if (type === "form") mocks.form = renderedProps as FormProps;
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
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, type, onClick, ...props }: ButtonProps) => {
    if (typeof children === "string") {
      mocks.buttons[children] = { children, type, onClick, ...props };
    }
    return createElement(
      "button",
      { type, onClick, "aria-pressed": props["aria-pressed"] },
      children,
    );
  },
}));

import CheckoutPage from "@/app/(storefront)/checkout/page";

const cart: CartResponse = {
  items: [
    {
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
    },
  ],
  subtotal: 500_000,
  totalItems: 1,
  totalWeightGram: 100,
};

const destination = {
  id: "dest-1",
  label: "Cicendo, Bandung",
};

const services = [
  {
    name: "Jalur Nugraha Ekakurir",
    code: "jne",
    service: "REG",
    description: "Layanan reguler",
    cost: 12_000,
    etd: "2-3 hari",
  },
  {
    name: "Jalur Nugraha Ekakurir",
    code: "jne",
    service: "SUPER ECONOMY EXPRESS DENGAN NAMA PANJANG",
    description: "Layanan ekonomi",
    cost: 12_345,
    etd: "10-14 hari kerja",
  },
];

function seedCheckoutState() {
  mocks.states = [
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
    [],
    "ready",
    "",
    "new",
    destination,
    "jne",
    services,
    false,
    "REG",
  ];
}

function renderCheckout() {
  mocks.cursor = 0;
  mocks.buttons = {};
  mocks.radios = {};
  mocks.form = null;
  return renderToStaticMarkup(createElement(CheckoutPage));
}

function clickButton(button: ButtonProps, submitForm: () => void) {
  button.onClick?.();
  if (!button.type || button.type === "submit") submitForm();
}

beforeEach(() => {
  vi.clearAllMocks();
  seedCheckoutState();
});

describe("kontrol pengiriman checkout", () => {
  it("memilih kurir lewat Button non-submit dan memperbarui pressed state", () => {
    const initialMarkup = renderCheckout();
    const submitForm = vi.fn();

    expect(initialMarkup).toContain('<button type="button" aria-pressed="true">JNE</button>');
    expect(initialMarkup).toContain('<button type="button" aria-pressed="false">TIKI</button>');
    expect(mocks.form?.onSubmit).toBeTypeOf("function");
    expect(mocks.buttons.JNE).toMatchObject({
      type: "button",
      variant: "primary",
      size: "sm",
      "aria-pressed": true,
    });

    clickButton(mocks.buttons.TIKI, submitForm);

    expect(submitForm).not.toHaveBeenCalled();
    expect(mocks.states[16]).toBe("tiki");

    const selectedMarkup = renderCheckout();
    expect(selectedMarkup).toContain('<button type="button" aria-pressed="false">JNE</button>');
    expect(selectedMarkup).toContain('<button type="button" aria-pressed="true">TIKI</button>');
    expect(mocks.buttons.TIKI).toMatchObject({
      variant: "primary",
      "aria-pressed": true,
    });
    expect(mocks.buttons.JNE).toMatchObject({
      variant: "secondary",
      "aria-pressed": false,
    });
  });

  it("merender native radio di dalam label bersama service, harga, dan ETD", () => {
    const initialMarkup = renderCheckout();

    expect(initialMarkup).toContain('role="radiogroup" aria-label="Layanan kurir"');
    expect(initialMarkup).toMatch(
      /<label[^>]*>\s*<input(?=[^>]*type="radio")(?=[^>]*name="shipping-service")(?=[^>]*value="REG")(?=[^>]*checked="")[^>]*\/?>/,
    );
    expect(initialMarkup).toMatch(
      /<label[^>]*>\s*<input(?=[^>]*type="radio")(?=[^>]*name="shipping-service")(?=[^>]*value="SUPER ECONOMY EXPRESS DENGAN NAMA PANJANG")[^>]*\/?>/,
    );
    expect(initialMarkup).toContain("REG");
    expect(initialMarkup).toContain("Rp 12.000");
    expect(initialMarkup).toContain("2-3 hari");
    expect(initialMarkup).toContain(services[1].service);
    expect(initialMarkup).toContain("Rp 12.345");
    expect(initialMarkup).toContain("10-14 hari kerja");
  });

  it("mengubah checked service setelah radio lain dipilih", () => {
    renderCheckout();

    expect(mocks.radios.REG.checked).toBe(true);
    expect(mocks.radios[services[1].service].checked).toBe(false);

    mocks.radios[services[1].service].onChange?.();

    expect(mocks.states[19]).toBe(services[1].service);
    renderCheckout();
    expect(mocks.radios.REG.checked).toBe(false);
    expect(mocks.radios[services[1].service].checked).toBe(true);
  });
});
