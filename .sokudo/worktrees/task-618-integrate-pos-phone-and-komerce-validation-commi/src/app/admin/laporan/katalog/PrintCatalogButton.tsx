"use client";

import Button from "@/components/ui/Button";

export function printCurrentCatalogPage(): void {
  window.print();
}

export default function PrintCatalogButton() {
  return (
    <Button type="button" variant="primary" className="min-h-11" onClick={printCurrentCatalogPage}>
      Simpan PDF / Cetak
    </Button>
  );
}
