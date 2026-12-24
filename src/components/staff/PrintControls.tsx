"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";

/** Print and back buttons above a receipt; opens the print dialog once on arrival. */
export const PrintControls = ({ autoPrint, backHref }: { autoPrint: boolean; backHref: string }) => {
  const { t } = useI18n();
  const printed = useRef(false);

  useEffect(() => {
    if (!autoPrint || printed.current) return;
    printed.current = true;
    // Let fonts settle so the first print isn't missing glyphs.
    const timer = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  return (
    <div className="mx-auto mb-5 flex w-[80mm] max-w-full justify-between gap-2 print:hidden">
      <Link href={backHref} className="btn-outline px-4 py-2 text-sm">
        {t("common.back")}
      </Link>
      <button type="button" onClick={() => window.print()} className="btn-primary px-5 py-2 text-sm">
        {t("receipt.print")}
      </button>
    </div>
  );
};
