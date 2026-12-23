import type { Metadata } from "next";
import clsx from "clsx";
import { LogoMark } from "@/components/brand/Logo";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { AddTableForm, PrintButton, TableActions } from "@/components/dashboard/TableControls";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { translator } from "@/lib/i18n/messages";
import { qrSvg, requestOrigin, tableUrl } from "@/lib/qr";
import { getRestaurant, getTables } from "@/lib/queries";
import { themeVars } from "@/lib/theme";

export const metadata: Metadata = { title: "Tables & QR" };

export default async function TablesPage() {
  const { membership } = await requireStaff(["owner", "manager"], "/app/tables");
  const restaurant = await getRestaurant(membership.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");
  const locale = await getLocale();
  const { t, num } = makeI18n(locale, restaurant.arabicDigits);
  const origin = await requestOrigin();
  const tables = await Promise.all(
    (await getTables(restaurant.id)).map(async (table) => {
      const url = tableUrl(origin, table.token);
      return { ...table, url, svg: await qrSvg(url, "#17120e", "#ffffff") };
    }),
  );
  const zones = [...new Set(tables.map((table) => table.zone))];
  const theme = restaurant.theme;
  // The printed card speaks both languages, whatever the dashboard is set to.
  const en = translator("en");
  const ar = translator("ar");

  return (
    <>
      <div className="print:hidden">
        <PageHeader title={t("tables.title")} subtitle={`${t("tables.countN", { n: num(tables.length) })} · ${t("tables.subtitle")}`} actions={<PrintButton />} />
        <AddTableForm zones={zones} />
      </div>

      {zones.map((zone) => (
        <section key={zone} className="mt-8 print:mt-0">
          <h2 className="label mb-3 print:hidden">{zone}</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5 print:grid-cols-3 print:gap-4">
            {tables
              .filter((table) => table.zone === zone)
              .map((table) => (
                <li key={table.id} className="break-inside-avoid">
                  <article
                    className={clsx("menu-theme relative overflow-hidden rounded-[28px] p-5 shadow-[0_18px_40px_-24px_rgb(23_18_14/0.45)] print:shadow-none", `tex-${theme.texture}`)}
                    style={themeVars(theme)}
                  >
                    <header className="relative flex items-center justify-between gap-3">
                      <span className="menu-display truncate text-sm">{restaurant.nameEn}</span>
                      <span className="menu-display truncate text-sm" lang="ar" dir="rtl">
                        {restaurant.nameAr}
                      </span>
                    </header>
                    <div className="relative mx-auto mt-4 w-full max-w-[12rem] rounded-2xl bg-white p-3.5 shadow-sm">
                      <div className="aspect-square [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: table.svg }} />
                    </div>
                    <div className="relative mt-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="menu-muted text-xs">{en("tables.scanToOrder")}</p>
                        <p className="menu-muted text-xs" lang="ar" dir="rtl">
                          {ar("tables.scanToOrder")}
                        </p>
                      </div>
                      <p className="menu-display text-5xl leading-none">{table.label}</p>
                    </div>
                    <p className="menu-muted relative mt-3 flex items-center gap-1.5 text-[0.65rem]">
                      <LogoMark className="size-3.5" />
                      Sufra · {table.seats} {en("tables.seats").toLowerCase()}
                    </p>
                  </article>
                  <TableActions id={table.id} label={table.label} url={table.url} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
