import { describe, expect, it, vi } from "vitest";
import { deleteAddressAfterConfirmation } from "@/components/profile/AddressBook";
import type { AddressDTO } from "@/lib/address-service";

const address: AddressDTO = {
  id: "address-2",
  label: "Kantor",
  recipientName: "Penerima Uji",
  recipientPhone: "081234567890",
  detailAddress: "Jl. Asia Afrika No. 12",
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

describe("penghapusan alamat di buku alamat", () => {
  it("tidak mengirim DELETE saat konfirmasi dibatalkan", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await deleteAddressAfterConfirmation(address.id, () => false, fetcher);

    expect(result).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("menghapus ID yang dipilih dan mengembalikan daftar kanonis termasuk default pengganti", async () => {
    const replacement = { ...address, id: "address-1", label: "Rumah", isDefault: true };
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ addresses: [replacement] }), { status: 200 }),
    );
    const result = await deleteAddressAfterConfirmation(address.id, () => true, fetcher);

    expect(fetcher).toHaveBeenCalledWith("/api/profile/addresses/address-2", expect.objectContaining({
      method: "DELETE",
      cache: "no-store",
      credentials: "same-origin",
    }));
    expect(result).toEqual([replacement]);
  });

  it("mempertahankan error server agar UI dapat menampilkan kegagalan", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: "Gagal memproses alamat. Coba lagi." }), { status: 500 }),
    );

    await expect(deleteAddressAfterConfirmation(address.id, () => true, fetcher))
      .rejects.toThrow("Gagal memproses alamat. Coba lagi.");
  });
});
