"use client";

import clsx from "clsx";

type SwitchProps = { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean };

export const Switch = ({ checked, onChange, label, disabled }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={clsx(
      "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
      checked ? "bg-olive" : "bg-[#d9cdb9]",
    )}
  >
    <span
      aria-hidden
      className={clsx("absolute top-1 size-5 rounded-full bg-cream shadow-sm transition-[inset-inline-start] duration-200", checked ? "start-6" : "start-1")}
    />
  </button>
);
