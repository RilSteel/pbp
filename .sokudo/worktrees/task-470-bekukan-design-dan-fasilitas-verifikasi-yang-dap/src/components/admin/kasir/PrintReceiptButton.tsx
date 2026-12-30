"use client";

import { Printer } from "lucide-react";
import Button from "@/components/ui/Button";

export default function PrintReceiptButton() {
  return (
    <Button type="button" variant="secondary" size="sm" className="inline-flex items-center gap-2" onClick={() => window.print()}>
      <Printer size={16} />
      Cetak
    </Button>
  );
}
