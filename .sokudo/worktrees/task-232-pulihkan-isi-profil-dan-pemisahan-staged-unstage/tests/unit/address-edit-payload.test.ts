import { describe, expect, it } from "vitest";
import {
  buildAddressCreate,
  buildAddressUpdate,
  checkoutAddressFieldsFromSaved,
  checkoutAddressSelection,
  defaultCheckoutAddress,
  destinationFromAddress,
  type DestinationResult,
} from "@/components/profile/AddressForm";
import type { AddressDTO } from "@/lib/address-service";

const original: AddressDTO = {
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

const values = {
  label: original.label,
  recipientName: original.recipientName,
  recipientPhone: original.recipientPhone,
  detailAddress: original.detailAddress,
  provinceName: original.provinceName,
  cityName: original.cityName,
  districtName: original.districtName,
  postalCode: original.postalCode,
};

const destination: DestinationResult = {
  id: 46720,
  label: "Blimbing, Malang, Jawa Timur 65126",
  province_name: "Jawa Timur",
  city_name: "KOTA MALANG",
  district_name: "BLIMBING",
  subdistrict_name: "PURWANTORO",
  zip_code: "65126",
};

describe("payload edit alamat", () => {
  it("membiarkan tujuan lama ketika hanya identitas atau detail diubah", () => {
    expect(buildAddressUpdate({ ...values, label: "Kantor", detailAddress: "Jl. Asia Afrika No. 12" }, original, original.destinationId))
      .toEqual({ label: "Kantor", detailAddress: "Jl. Asia Afrika No. 12" });
  });

  it("mengirim lokasi utuh bersama ID dari hasil pencarian baru", () => {
    expect(buildAddressUpdate({ ...values, provinceName: "Jawa Timur", cityName: "KOTA MALANG", districtName: "BLIMBING", postalCode: "65126" }, original, String(destination.id))).toEqual({
      provinceName: "Jawa Timur",
      cityName: "KOTA MALANG",
      districtName: "BLIMBING",
      postalCode: "65126",
      destinationId: "46720",
    });
  });

  it("tidak membuat PATCH kosong", () => {
    expect(buildAddressUpdate(values, original, original.destinationId)).toBeNull();
  });

  it("mempertahankan alamat legacy tanpa tujuan saat hanya identitas diedit", () => {
    const legacy = { ...original, destinationId: null };
    expect(buildAddressUpdate({ ...values, label: "Gudang" }, legacy, null)).toEqual({ label: "Gudang" });
  });

  it("membuat payload alamat baru dari hasil pencarian tujuan", () => {
    expect(buildAddressCreate(values, destination)).toEqual({
      ...values,
      provinceName: "Jawa Timur",
      cityName: "KOTA MALANG",
      districtName: "BLIMBING",
      postalCode: "65126",
      destinationId: "46720",
    });
  });

  it("menolak ID tujuan yang dapat kehilangan presisi numerik", () => {
    expect(destinationFromAddress({ ...original, destinationId: "9007199254740993" })).toBeNull();
  });

  it("memetakan alamat tersimpan ke field payload POST order aktual", () => {
    expect(checkoutAddressFieldsFromSaved(original)).toEqual({
      recipientName: "Penerima Uji",
      recipientPhone: "081234567890",
      fullAddress: "Jl. Sukajadi No. 10",
      provinceName: "Jawa Barat",
      cityName: "Bandung",
      districtName: "Coblong",
      postalCode: "40132",
      destinationId: "123456",
      rajaOngkirCityId: "123456",
    });
  });

  it("memilih alamat default yang bisa dikirim dan mengabaikan alamat legacy", () => {
    expect(defaultCheckoutAddress([original])).toBe(original);
    const legacy = { ...original, destinationId: null, isDefault: true };
    expect(defaultCheckoutAddress([legacy])).toBeNull();
    expect(checkoutAddressSelection([legacy], original.id)).toEqual({ address: null, destination: null });
    expect(checkoutAddressSelection([original], "new")).toEqual({ address: null, destination: null });

    const secondary = { ...original, id: "address-2", isDefault: false };
    expect(defaultCheckoutAddress([legacy, secondary])).toBe(secondary);
    const selected = checkoutAddressSelection([original, secondary], secondary.id);
    expect(selected.address).toBe(secondary);
    expect(checkoutAddressFieldsFromSaved(selected.address!)).toMatchObject({
      recipientName: secondary.recipientName,
      fullAddress: secondary.detailAddress,
      destinationId: secondary.destinationId,
      rajaOngkirCityId: secondary.destinationId,
    });
  });
});
