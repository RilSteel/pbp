"use client";

type NoteChipProps = {
  label: string;
  emoji: string;
  active?: boolean;
  onClick?: () => void;
};

export default function NoteChip({
  label,
  emoji,
  active = false,
  onClick,
}: NoteChipProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-5 py-2.5 rounded-full text-sm border cursor-pointer
        transition-all duration-200
        ${
          active
            ? "bg-primary border-primary text-button-text"
            : "bg-transparent text-text-muted border-border hover:border-primary hover:text-primary"
        }
      `}
    >
      <span className="text-base">{emoji}</span>
      {label}
    </button>
  );
}
