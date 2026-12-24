import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApprovalButton } from "@/components/admin/ApprovalButton";
import { Logo } from "@/components/brand/Logo";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getUser } from "@/lib/auth/session";
import { I18nProvider } from "@/lib/i18n/client";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Restaurants · Admin", robots: { index: false } };

/** For the Sufra team only: approve new restaurants so their guests can order. */
export default async function AdminPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  const locale = await getLocale();
  const { t, num } = makeI18n(locale, false);
  const db = await supabaseServer();

  const { data: isAdmin } = await db.rpc("is_platform_admin");
  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-md px-6 py-24 text-center">
        <Logo className="mx-auto h-8" />
        <p className="mt-8 font-semibold">{t("admin.notAllowed")}</p>
        <Link href="/app" className="mt-4 inline-block text-sm text-stone underline">sufra</Link>
      </main>
    );
  }

  const { data, error } = await db.rpc("admin_restaurants");
  if (error) throw new Error(error.message);
  const restaurants = data ?? [];
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <I18nProvider locale={locale} arabicDigits={false}>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
        <Link href="/app" aria-label="Sufra" className="mb-8 inline-block">
          <Logo className="h-7" />
        </Link>
        <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />

        {restaurants.length === 0 ? (
          <p className="rounded-3xl bg-cream p-6 text-stone ring-1 ring-line">{t("admin.empty")}</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-cream ring-1 ring-line">
            {restaurants.map((r) => {
              const live = r.approved_at !== null;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold">
                      <span className="truncate">{r.name_en}</span>
                      <span className="truncate font-normal text-stone" dir="rtl">{r.name_ar}</span>
                      <span className={live ? "rounded-full bg-olive/15 px-2.5 py-0.5 text-xs text-olive" : "rounded-full bg-saffron/20 px-2.5 py-0.5 text-xs text-saffron-deep"}>
                        {live ? t("admin.live") : t("admin.waiting")}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-sm text-stone">
                      {[r.owner_name, r.owner_email].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-0.5 text-xs text-stone">
                      {t("admin.signedUp", { date: date.format(r.created_at) })} ·{" "}
                      {t("admin.counts", { tables: num(r.tables), items: num(r.items), orders: num(r.orders) })}
                    </p>
                  </div>
                  <ApprovalButton restaurantId={r.id} name={r.name_en} live={live} />
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </I18nProvider>
  );
}
