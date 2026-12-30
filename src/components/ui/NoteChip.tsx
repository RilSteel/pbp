"use client";

import Button from "@/components/ui/Button";

type NoteChipProps = {
  label: string;
  active?: boolean;
  onClick?: () => void;
};

export default function NoteChip({
  label,
  active = false,
  onClick,
}: NoteChipProps) {
  return (
    <Button
      type="button"
      variant={active ? "primary" : "secondary"}
      size="sm"
      aria-pressed={active}
      onClick={onClick}
      className="max-w-full gap-2 whitespace-normal px-5 py-2.5 text-left"
    >
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </Button>
  );
}
