"use client";

import Button from "@/components/ui/Button";

type Method = "cash" | "midtrans" | "qris" | "bank_transfer";

type Props = {
  value: Method;
  onChange: (value: Method) => void;
  midtransEnabled?: boolean;
};

const METHODS: { id: Method; label: string; available: boolean }[] = [
  { id: "cash", label: "Tunai (Cash)", available: true },
  { id: "midtrans", label: "Midtrans", available: true },
  { id: "bank_transfer", label: "Transfer Manual", available: true },
];

export default function PaymentMethodSelector({ value, onChange, midtransEnabled = true }: Props) {
  const midtransOff = !midtransEnabled;
  return (
    <div>
    <div className="inline-flex flex-wrap items-center gap-2">
      {METHODS.map((m) => {
        const disabled = !m.available || (m.id === "midtrans" && midtransOff);
        return (
          <Button
            key={m.id}
            type="button"
            variant={value === m.id ? "primary" : "secondary"}
            size="sm"
            disabled={disabled}
            onClick={() => !disabled && onChange(m.id)}
          >
            {m.label}
          </Button>
        );
      })}
    </div>
    {midtransOff && (
      <p className="mt-1.5 text-xs text-text-muted">Midtrans: Belum dikonfigurasi</p>
    )}
    </div>
  );
}
