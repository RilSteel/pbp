import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type NativeProps = Record<string, unknown> & {
  children?: ReactNode;
  id?: string;
  type?: string;
  value?: string;
  disabled?: boolean;
  onChange?: (event: { target: { value: string } }) => void;
  onClick?: () => void;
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

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children?: ReactNode; href: string }) =>
    createElement("a", { href, ...props }, children),
}));

vi.mock("react/jsx-dev-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react/jsx-dev-runtime")>();
  const capture: typeof actual.jsxDEV = (type, props, key, isStaticChildren, source, self) => {
    if (typeof type === "string") harness.elements.push({ type, props: props as NativeProps });
    return actual.jsxDEV(type, props, key, isStaticChildren, source, self);
  };
  return { ...actual, jsxDEV: capture };
});

let AddressBook: ComponentType;

beforeAll(async () => {
  const actual = await vi.importActual("@/components/profile/AddressBook");
  AddressBook = (actual as { default: ComponentType }).default;
});

const address = {
  id: "address-1",
  label: "Rumah",
  recipientName: "Penerima Uji",
  recipientPhone: "081234567890",
  detailAddress: "Jl. Sukajadi No. 10",
  destinationId: "123456",
  provinceCity: "Bandung, Jawa Barat",
  provinceName: "Jawa Barat",
  cityName: "Bandung",
  districtName: "Coblong",
  postalCode: "40132",
  isDefault: true,
  createdAt: "2026-10-03T00:00:00.000Z",
  updatedAt: "2026-10-03T00:00:00.000Z",
};

const destination = {
  id: 771234,
  label: "Kecamatan Dengan Nama Sangat Panjang, Kota Dengan Nama Sangat Panjang, Provinsi Dengan Nama Sangat Panjang 65126",
  province_name: "Provinsi Dengan Nama Sangat Panjang",
  city_name: "Kota Dengan Nama Sangat Panjang",
  district_name: "Kecamatan Dengan Nama Sangat Panjang",
  subdistrict_name: "Kelurahan Uji",
  zip_code: "65126",
};

function renderAddressBook() {
  harness.cursor = 0;
  harness.elements = [];
  return renderToStaticMarkup(createElement(AddressBook));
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
  harness.states = ["ready", [address], null, false, null, null, "", "", ""];
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("fetch", vi.fn());
});

describe("pencarian tujuan melalui AddressBook", () => {
  it("mengunci jalur tambah dan edit tanpa mengirim CRUD sebelum submit", () => {
    renderAddressBook();
    buttonNamed("Tambah alamat").onClick?.();

    let markup = renderAddressBook();
    expect(markup).toContain('<label for="address-destination"');
    expect(markup).toContain('id="address-destination-help"');
    expect(markup).toContain("Pilih hasil pencarian agar tujuan dan kode pos sesuai data kurir.");

    harness.states[15] = true;
    harness.states[16] = "Pencarian alamat belum berhasil. Coba lagi.";
    markup = renderAddressBook();
    expect(markup).toContain("Mencari alamat…");
    expect(markup).toContain("Pencarian alamat belum berhasil. Coba lagi.");
    harness.states[15] = false;
    harness.states[16] = "";

    const longQuery = "Kecamatan dengan nama pencarian panjang";
    element("input", (props) => props.id === "address-destination")
      .onChange?.({ target: { value: longQuery } });
    expect(harness.states[13]).toBe(longQuery);
    expect(harness.states[11]).toBeNull();
    expect(fetch).not.toHaveBeenCalled();

    harness.states[14] = [destination];
    markup = renderAddressBook();
    expect(markup).toContain(destination.label);
    const renderedDestination = (harness.states[14] as Array<typeof destination>)[0];
    const resultButton = buttonNamed(destination.label);
    expect(resultButton).toMatchObject({ type: "button", "aria-busy": false });
    const submitForm = vi.fn();
    resultButton.onClick?.();
    if (!resultButton.type || resultButton.type === "submit") submitForm();

    expect(submitForm).not.toHaveBeenCalled();
    expect(harness.states[11]).toBe(renderedDestination);
    expect(harness.states[12]).toBe(true);
    expect(harness.states[9]).toMatchObject({
      provinceName: destination.province_name,
      cityName: destination.city_name,
      districtName: destination.district_name,
      postalCode: destination.zip_code,
    });
    expect(fetch).not.toHaveBeenCalled();

    markup = renderAddressBook();
    expect(element("input", (props) => props.id === "address-destination").value).toBe(destination.label);
    expect(markup).toContain(
      `${destination.district_name}, ${destination.city_name}, ${destination.province_name} ${destination.zip_code}`,
    );
    expect(buttonNamed("Simpan alamat").type).toBe("submit");
    expect(buttonNamed("Batal").type).toBe("button");

    buttonNamed("Batal").onClick?.();
    renderAddressBook();
    element("button", (props) => props.id === "edit-address-address-1").onClick?.();
    markup = renderAddressBook();
    expect(markup).toContain("Edit alamat: Rumah");
    expect(markup).toContain('id="address-destination"');
    expect(buttonNamed("Simpan perubahan").type).toBe("submit");

    harness.states[3] = true;
    renderAddressBook();
    expect(element("button", (props) => props.type === "submit")).toMatchObject({
      disabled: true,
      "aria-busy": true,
    });
    expect(buttonNamed("Batal").disabled).toBe(true);

    harness.states[3] = false;
    harness.states[0] = "error";
    renderAddressBook();
    expect(buttonNamed("Simpan perubahan").disabled).toBe(true);
    expect(buttonNamed("Batal").disabled).toBe(false);

    harness.states[0] = "ready";
    renderAddressBook();
    buttonNamed("Batal").onClick?.();
    markup = renderAddressBook();
    expect(markup).not.toContain("Edit alamat: Rumah");
    expect(markup).toContain("Edit alamat Rumah");
    expect(fetch).not.toHaveBeenCalled();
  });
});
