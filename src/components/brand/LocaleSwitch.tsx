"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import clsx from "clsx";
import { setLocale } from "@/lib/i18n/actions";
import type { Locale } from "@/lib/money";

export const LocaleSwitch = ({ locale, className }: { locale: Locale; className?: string }) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      disabled={pending}
      lang={next}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
      className={clsx("rounded-full px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-black/5", className)}
    >
      {next === "ar" ? "العربية" : "English"}
    </button>
  );
};
