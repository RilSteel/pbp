"use client";

import Button from "@/components/ui/Button";

export default function PrintInvoiceButton() {
  return <Button type="button" onClick={() => window.print()}>Cetak Invoice</Button>;
}
