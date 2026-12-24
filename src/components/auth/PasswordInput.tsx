"use client";

import { useState, type ComponentProps } from "react";
import { useI18n } from "@/lib/i18n/client";

/** A password field with a button that shows or hides what was typed. */
export const PasswordInput = (props: Omit<ComponentProps<"input">, "type">) => {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  return (
    <span className="relative block">
      <input {...props} type={visible ? "text" : "password"} dir="ltr" className="field py-3 pe-12" />
      <button
        type="button"
        onClick={() => setVisible((shown) => !shown)}
        aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
        aria-pressed={visible}
        className="absolute inset-y-0 end-1 my-auto flex size-10 items-center justify-center rounded-lg text-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M4 20 20 4" />}
        </svg>
      </button>
    </span>
  );
};
