"use client";

import Button from "@/components/ui/Button";

export default function PrintButton() {
  return (
    <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
      Cetak laporan
    </Button>
  );
}
