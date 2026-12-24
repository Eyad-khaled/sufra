import { makeI18n } from "@/lib/i18n/format";
import type { Locale } from "@/lib/money";

/** Shown above every dashboard page until the Sufra team approves the restaurant. */
export const PendingApproval = ({ locale }: { locale: Locale }) => {
  const { t } = makeI18n(locale, false);
  return (
    <div role="status" className="mb-6 flex gap-3 rounded-3xl bg-saffron/15 p-4 ring-1 ring-saffron/40 sm:p-5">
      <svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-saffron-deep" aria-hidden>
        <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M10 5.5V10l3 2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      <div>
        <p className="font-semibold">{t("pending.title")}</p>
        <p className="mt-0.5 max-w-[65ch] text-sm text-stone">{t("pending.body")}</p>
      </div>
    </div>
  );
};
