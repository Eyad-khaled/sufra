import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { BarChart, type Bar } from "@/components/dashboard/BarChart";
import { LiveRefresh } from "@/components/dashboard/LiveRefresh";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RankedBars } from "@/components/dashboard/RankedBars";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import type { OrderStatus } from "@/lib/menu/types";
import { requestTime } from "@/lib/clock";
import { getAnalytics, getLiveOrders, getRestaurant } from "@/lib/queries";

export const metadata: Metadata = { title: "Overview" };

const STATUS_CHIP: Partial<Record<OrderStatus, string>> = {
  received: "bg-saffron text-ink",
  preparing: "bg-sand text-ink",
  ready: "bg-olive text-cream",
};

export default async function OverviewPage({ searchParams }: PageProps<"/app">) {
  const { user, membership } = await requireStaff(["owner", "manager"], "/app");
  const restaurant = await getRestaurant(membership.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");
  const locale = await getLocale();
  const { welcome } = await searchParams;
  const { t, money, num, pick, time } = makeI18n(locale, restaurant.arabicDigits);
  const [analytics, liveOrders] = await Promise.all([getAnalytics(restaurant.id), getLiveOrders(restaurant.id)]);
  const live = liveOrders.filter((order) => order.status !== "served");
  const now = requestTime();

  const localeTag = locale === "ar" ? (restaurant.arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB";
  const percent = (value: number, signed = false) =>
    new Intl.NumberFormat(localeTag, { style: "percent", maximumFractionDigits: 0, signDisplay: signed ? "exceptZero" : "auto" }).format(value);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "overview.greeting.morning" : hour < 17 ? "overview.greeting.afternoon" : "overview.greeting.evening";
  const firstName = user.name.split(" ")[0] ?? user.name;
  const restaurantName = pick(restaurant.nameEn, restaurant.nameAr);

  const { today, yesterday } = analytics;
  const revenueDelta = yesterday.revenue > 0 ? (today.revenue - yesterday.revenue) / yesterday.revenue : null;
  const ordersDelta = yesterday.orders > 0 ? (today.orders - yesterday.orders) / yesterday.orders : null;

  /* 14-day revenue: label every other day, ending on "Today". */
  const dayShort = new Intl.DateTimeFormat(localeTag, { day: "numeric" });
  const dayLong = new Intl.DateTimeFormat(localeTag, { weekday: "short", day: "numeric", month: "short" });
  const lastDay = analytics.daily.length - 1;
  const dailyBars: Bar[] = analytics.daily.map((day, index) => ({
    key: String(day.day),
    label: index === lastDay ? t("orders.today") : (lastDay - index) % 2 === 0 ? dayShort.format(day.day) : "",
    value: day.revenue,
    title: index === lastDay ? `${t("orders.today")} · ${dayLong.format(day.day)}` : dayLong.format(day.day),
    display: money(day.revenue),
    detail: [t("overview.ordersN", { n: num(day.orders) })],
  }));

  /* Busy hours: only the span the restaurant actually trades in. */
  const firstHour = analytics.hourly.findIndex((count) => count > 0);
  const lastHour = 23 - [...analytics.hourly].reverse().findIndex((count) => count > 0);
  const clock = (h: number) => time(new Date(2000, 0, 1, h % 24).getTime());
  const hourBars: Bar[] =
    firstHour < 0
      ? []
      : Array.from({ length: lastHour - firstHour + 1 }, (_, index) => {
          const h = firstHour + index;
          const count = analytics.hourly[h] ?? 0;
          return {
            key: `h${h}`,
            label: h % 3 === 0 ? clock(h) : "",
            value: count,
            title: `${clock(h)}–${clock(h + 1)}`,
            display: t("overview.ordersN", { n: num(count) }),
          };
        });

  return (
    <>
      <PageHeader
        title={t(greeting, { name: firstName })}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              {restaurantName} · {new Intl.DateTimeFormat(localeTag, { weekday: "long", day: "numeric", month: "long" }).format(now)}
            </span>
            <LiveRefresh restaurantId={restaurant.id} />
          </span>
        }
        actions={
          <Link href="/kitchen" className="btn-primary">
            {t("overview.openKitchen")}
          </Link>
        }
      />

      {welcome === "1" && (
        <section className="relative mb-6 overflow-hidden rounded-3xl bg-saffron p-6 text-ink">
          <div className="tex-dots pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold">{t("overview.welcomeTitle", { name: restaurantName })}</h2>
              <p className="mt-1 text-sm text-ink/75">{t("overview.welcomeBody")}</p>
            </div>
            <Link href="/app" className="btn-ghost px-3 py-1.5 text-sm" aria-label={t("common.close")}>
              {t("common.close")}
            </Link>
          </div>
          <ol className="relative mt-5 grid gap-3 sm:grid-cols-3">
            {(
              [
                ["/app/menu", "overview.step.menu"],
                ["/app/brand", "overview.step.brand"],
                ["/app/tables", "overview.step.tables"],
              ] as const
            ).map(([href, key], index) => (
              <li key={href}>
                <Link href={href} className="flex h-full items-center gap-3 rounded-2xl bg-cream/80 p-4 font-semibold transition-colors hover:bg-cream">
                  <span className="font-display flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm text-cream">{num(index + 1)}</span>
                  {t(key)}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-label={t("overview.title", { name: restaurantName })} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.7fr)_repeat(3,minmax(0,1fr))]">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-cream sm:col-span-2 lg:col-span-1">
          <div className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full bg-saffron/25 blur-3xl" aria-hidden />
          <div className="tex-dots pointer-events-none absolute inset-0 text-cream" aria-hidden />
          <p className="relative text-sm text-cream/70">{t("overview.revenue")}</p>
          <p className="relative mt-3 text-[clamp(2rem,3vw,3rem)] leading-none font-semibold tracking-tight whitespace-nowrap">{money(Math.round(today.revenue / 100) * 100)}</p>
          <Delta value={revenueDelta} label={revenueDelta === null ? null : t("overview.vsYesterday", { pct: percent(revenueDelta, true) })} flat={t("overview.flat")} tone="dark" />
        </div>
        <StatTile label={t("overview.orders")} value={num(today.orders)}>
          <Delta value={ordersDelta} label={ordersDelta === null ? null : t("overview.vsYesterday", { pct: percent(ordersDelta, true) })} flat={t("overview.flat")} tone="light" />
        </StatTile>
        <StatTile label={t("overview.avgTicket")} value={today.orders ? money(Math.round(today.avgTicket / 100) * 100) : "–"} />
        <StatTile label={t("overview.live")} value={num(today.live)}>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-stone">
            <span className={clsx("size-2 rounded-full", today.live > 0 ? "animate-pulse-soft bg-olive" : "bg-line")} aria-hidden />
            <Link href="/kitchen" className="underline-offset-2 hover:underline">
              {t("app.kitchen")}
            </Link>
          </p>
        </StatTile>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Card title={t("overview.daily")} hint={t("overview.dailyHint")}>
          {dailyBars.some((bar) => bar.value > 0) ? (
            <BarChart bars={dailyBars} unit="money" ariaLabel={`${t("overview.daily")}: ${t("overview.dailyHint")}`} />
          ) : (
            <p className="py-10 text-center text-sm text-stone">{t("overview.noData")}</p>
          )}
        </Card>
        <Card title={t("overview.bestSellers")} hint={t("overview.bestSellersHint")}>
          {analytics.bestSellers.length === 0 ? (
            <p className="py-10 text-center text-sm text-stone">{t("overview.noData")}</p>
          ) : (
            <RankedBars
              rows={analytics.bestSellers.map((item) => ({
                key: item.nameEn,
                name: pick(item.nameEn, item.nameAr),
                value: item.qty,
                display: num(item.qty),
                detail: money(item.revenue),
              }))}
              valueHeading={t("overview.soldCol")}
              detailHeading={t("overview.revenue")}
              tableLabel={t("common.showTable")}
            />
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Card title={t("overview.hourly")} hint={t("overview.hourlyHint")}>
          {hourBars.length ? (
            <BarChart bars={hourBars} unit="count" height={200} ariaLabel={`${t("overview.hourly")}: ${t("overview.hourlyHint")}`} />
          ) : (
            <p className="py-10 text-center text-sm text-stone">{t("overview.noData")}</p>
          )}
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <StatTile
            label={t("overview.prep")}
            value={analytics.avgPrepMinutes === null ? "–" : t("common.minutes", { n: num(Math.round(analytics.avgPrepMinutes)) })}
          >
            <p className="mt-2 text-xs text-stone">{t("overview.prepHint")}</p>
          </StatTile>
          <StatTile label={t("overview.identified")} value={percent(analytics.identifiedShare)}>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3e2c2]" role="presentation">
              <div className="h-full rounded-full bg-saffron-deep" style={{ width: `${Math.round(analytics.identifiedShare * 100)}%` }} />
            </div>
            <p className="mt-2 text-xs text-stone">{t("overview.identifiedHint")}</p>
          </StatTile>
        </div>
      </div>

      <Card
        className="mt-4"
        title={t("overview.liveOrders")}
        action={
          <Link href="/app/orders" className="text-sm font-semibold underline-offset-2 hover:underline">
            {t("overview.seeAll")}
          </Link>
        }
      >
        {live.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone">{t("overview.noLive")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {live.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="font-display flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-lg font-extrabold">{order.tableLabel}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {t("common.order", { n: num(order.number) })}
                    <span className="ms-2 font-normal text-stone">{order.guestName ?? t("orders.anonymous")}</span>
                  </p>
                  <p className="truncate text-sm text-stone">
                    {order.lines.map((line) => `${num(line.qty)}× ${pick(line.nameEn, line.nameAr)}`).join(" · ")}
                  </p>
                </div>
                <span className="text-sm text-stone tabular">{t("common.minutes", { n: num(Math.max(0, Math.floor((now - order.createdAt) / 60_000))) })}</span>
                <span className={clsx("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_CHIP[order.status])}>{t(`status.${order.status}`)}</span>
                <span className="w-24 text-end font-semibold tabular">{money(order.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

const Card = ({
  title,
  hint,
  action,
  className,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={clsx("card p-5", className)}>
    <header className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-bold">{title}</h2>
        {hint && <p className="text-xs text-stone">{hint}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
);

const StatTile = ({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) => (
  <div className="card flex flex-col justify-between p-5">
    <p className="text-sm text-stone">{label}</p>
    <div>
      <p className="mt-3 text-[clamp(1.5rem,2vw,1.9rem)] font-semibold tracking-tight whitespace-nowrap">{value}</p>
      {children}
    </div>
  </div>
);

/** Signed change with an arrow, so direction never relies on colour alone. */
const Delta = ({ value, label, flat, tone }: { value: number | null; label: string | null; flat: string; tone: "dark" | "light" }) => {
  if (value === null || label === null) return null;
  const direction = Math.abs(value) < 0.005 ? "flat" : value > 0 ? "up" : "down";
  const color =
    direction === "flat" ? (tone === "dark" ? "text-cream/70" : "text-stone") : direction === "up" ? (tone === "dark" ? "text-[#b6d98f]" : "text-olive") : tone === "dark" ? "text-[#ffb59c]" : "text-[#a8360f]";
  return (
    <p className={clsx("relative mt-3 flex items-center gap-1.5 text-xs font-semibold", color)}>
      {direction !== "flat" && (
        <svg viewBox="0 0 12 12" className={clsx("size-3", direction === "down" && "rotate-180")} aria-hidden>
          <path d="M6 2.5v7M2.75 5.5 6 2.25 9.25 5.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {direction === "flat" ? flat : label}
    </p>
  );
};
