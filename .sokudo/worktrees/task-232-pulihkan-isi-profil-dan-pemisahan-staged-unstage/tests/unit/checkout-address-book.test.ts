import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const checkoutSource = readFileSync(
  join(process.cwd(), "src/app/(storefront)/checkout/page.tsx"),
  "utf8",
);

describe("integrasi alamat tersimpan di checkout", () => {
  it("memakai tujuan yang sudah tersimpan tanpa mengandalkan batas hasil pencarian 10", () => {
    expect(checkoutSource).toContain('fetch("/api/profile/addresses"');
    expect(checkoutSource).not.toContain('fetch(`/api/shipping/search?q=${encodeURIComponent(query)}`');
    expect(checkoutSource).toContain("const preferred = defaultCheckoutAddress(next)");
    expect(checkoutSource).toContain("setSelectedDest(destinationFromAddress(preferred))");
    expect(checkoutSource).toContain("setSelectedDest(selection.destination)");
    expect(checkoutSource).toContain("server tetap menghitung ongkir dan memvalidasi ID");
    expect(checkoutSource).toContain('<option value="new">Alamat baru</option>');
    expect(checkoutSource).toContain('disabled={!destinationFromAddress(address)}');
    expect(checkoutSource).toContain("Lengkapi tujuan di profil");
  });

  it("mengirim field alamat kanonis dan membuang pilihan ongkir saat alamat diganti", () => {
    expect(checkoutSource).toContain("checkoutAddressFieldsFromSaved(selectedSavedAddress)");
    expect(checkoutSource).toContain("...(savedAddressPayload ?? {");
    expect(checkoutSource).toContain("resetShippingSelection();");
    expect(checkoutSource).toContain("setSelectedDest(null);");
  });

  it("mempertahankan redirect login untuk checkout tanpa sesi", () => {
    expect(checkoutSource).toContain('if (status === "unauthenticated")');
    expect(checkoutSource).toContain('router.push("/login")');
  });
});
