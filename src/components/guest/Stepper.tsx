"use client";

import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  size?: "md" | "sm";
};

export const Stepper = ({ value, onChange, min = 0, max = 20, label, size = "md" }: StepperProps) => {
  const { num, t } = useI18n();
  const button = clsx(
    "flex items-center justify-center rounded-full transition-transform active:scale-90 disabled:opacity-30",
    size === "md" ? "size-11" : "size-8",
  );
  return (
    <div role="group" aria-label={label} className="menu-surface menu-line inline-flex w-fit items-center gap-1 rounded-full border p-1">
      <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={t("common.decrease")}>
        <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
          <path d="M3 8h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      <output className={clsx("min-w-6 text-center font-semibold tabular", size === "sm" && "text-sm")} aria-live="polite">
        {num(value)}
      </output>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={t("common.increase")}>
        <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
          <path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
};
