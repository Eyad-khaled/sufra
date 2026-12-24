import type { Metadata } from "next";
import { PrintControls } from "@/components/staff/PrintControls";
import { requireStaff } from "@/lib/auth/session";
import { I18nProvider } from "@/lib/i18n/client";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { getReceiptOrders, getRestaurant } from "@/lib/queries";
import { buildReceipt } from "@/lib/receipt";

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * A printable receipt. `?table=` bills every served, unpaid order on that table
 * (what "Mark paid" settles); `?order=` reprints a single order.
 */
export default async function ReceiptPage({ searchParams }: PageProps<"/receipt">) {
  const { membership } = await requireStaff(["owner", "manager", "waiter"], "/floor");
  const params = await searchParams;
  const tableId = first(params.table);
  const orderId = first(params.order);
  const [restaurant, orders, locale] = await Promise.all([
    getRestaurant(membership.restaurantId),
    getReceiptOrders(membership.restaurantId, tableId ? { tableId } : { orderId: orderId ?? "" }),
    getLocale(),
  ]);
  if (!restaurant) throw new Error("Restaurant not found");
  const { t, money, num, pick, dir } = makeI18n(locale, restaurant.arabicDigits);
  const receipt = buildReceipt(orders);

  const localeTag = locale === "ar" ? (restaurant.arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB";
  const stamp = new Intl.DateTimeFormat(localeTag, { dateStyle: "medium", timeStyle: "short" });

  return (
    <I18nProvider locale={locale} arabicDigits={restaurant.arabicDigits}>
    <main dir={dir} lang={locale} className="receipt-page min-h-dvh bg-sand/60 py-8 print:bg-white print:py-0">
      <PrintControls autoPrint={!!receipt} backHref={tableId ? "/floor" : "/app/orders"} />

      <article className="receipt mx-auto w-[80mm] max-w-full bg-white px-5 py-6 text-[13px] leading-snug text-black shadow-lg print:w-full print:px-0 print:py-0 print:shadow-none">
        <header className="text-center">
          <h1 className="text-lg font-extrabold">{restaurant.nameEn}</h1>
          {restaurant.nameAr && restaurant.nameAr !== restaurant.nameEn && (
            <p dir="rtl" className="font-bold">
              {restaurant.nameAr}
            </p>
          )}
        </header>

        {!receipt ? (
          <p className="mt-6 text-center">{t("receipt.empty")}</p>
        ) : (
          <>
            <dl className="receipt-rule mt-4 space-y-0.5 pt-3">
              <Row label={t("receipt.table")} value={receipt.tableLabel} />
              <Row label={receipt.orderNumbers.length > 1 ? t("receipt.orders") : t("receipt.order")} value={receipt.orderNumbers.map((n) => `#${num(n)}`).join(" · ")} />
              <Row label={t("receipt.date")} value={stamp.format(receipt.firstAt)} />
              {receipt.guestNames.length > 0 && <Row label={t("receipt.guest")} value={receipt.guestNames.join(", ")} />}
            </dl>

            <table className="receipt-rule mt-3 w-full pt-2">
              <thead className="sr-only">
                <tr>
                  <th>{t("receipt.item")}</th>
                  <th>{t("receipt.amount")}</th>
                </tr>
              </thead>
              <tbody>
                {receipt.lines.map((line, index) => (
                  <tr key={index} className="align-top">
                    <td className="py-1 pe-2">
                      <span className="font-semibold tabular">{num(line.qty)}×</span> {pick(line.nameEn, line.nameAr)}
                      {line.options.length > 0 && <span className="block text-[11px] opacity-75">+ {line.options.map((option) => pick(option.nameEn, option.nameAr)).join(", ")}</span>}
                      {line.qty > 1 && <span className="block text-[11px] opacity-75 tabular">{t("receipt.each", { price: money(line.unitPrice) })}</span>}
                    </td>
                    <td className="py-1 text-end whitespace-nowrap tabular">{money(line.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="receipt-rule mt-2 space-y-0.5 pt-2">
              <Row label={t("receipt.subtotal")} value={money(receipt.subtotal)} />
              {receipt.service > 0 && <Row label={t("receipt.service", { pct: num(restaurant.servicePct) })} value={money(receipt.service)} />}
              {receipt.vat > 0 && <Row label={t("receipt.vat", { pct: num(restaurant.vatPct) })} value={money(receipt.vat)} />}
            </dl>
            <p className="receipt-rule mt-2 flex justify-between pt-2 text-base font-extrabold">
              <span>{t("receipt.total")}</span>
              <span className="tabular">{money(receipt.total)}</span>
            </p>

            <footer className="receipt-rule mt-4 pt-3 text-center">
              <p className="font-semibold">{t("receipt.thanks")}</p>
              <p className="mt-1 text-[11px] opacity-60">sufra · سفرة</p>
            </footer>
          </>
        )}
      </article>
    </main>
    </I18nProvider>
  );
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-3">
    <dt>{label}</dt>
    <dd className="text-end tabular">{value}</dd>
  </div>
);
