import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { LiveRefresh } from "@/components/dashboard/LiveRefresh";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/menu/types";
import { requestTime } from "@/lib/clock";
import { getOrderHistory, getRestaurant } from "@/lib/queries";

export const metadata: Metadata = { title: "Orders" };

const RANGES = ["today", "7", "30"] as const;
type Range = (typeof RANGES)[number];

const STATUS_CHIP: Record<OrderStatus, string> = {
  received: "bg-saffron text-ink",
  preparing: "bg-sand text-ink",
  ready: "bg-olive text-cream",
  served: "bg-cream text-ink ring-1 ring-line",
  cancelled: "bg-transparent text-[#a8360f] ring-1 ring-[#a8360f]/30",
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function OrdersPage({ searchParams }: PageProps<"/app/orders">) {
  const { membership } = await requireStaff(["owner", "manager"], "/app/orders");
  const restaurant = await getRestaurant(membership.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");
  const locale = await getLocale();
  const { t, money, num, pick, time } = makeI18n(locale, restaurant.arabicDigits);
  const params = await searchParams;

  const range: Range = RANGES.find((value) => value === first(params.range)) ?? "today";
  const statusParam = first(params.status);
  const status: OrderStatus | "all" = ORDER_STATUSES.find((value) => value === statusParam) ?? "all";

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const days = range === "today" ? (requestTime() - startOfToday.getTime()) / 86_400_000 : Number(range);
  const orders = await getOrderHistory(restaurant.id, { status, days, limit: 400 });
  const total = orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.total, 0);

  const localeTag = locale === "ar" ? (restaurant.arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB";
  const dayFormat = new Intl.DateTimeFormat(localeTag, { weekday: "short", day: "numeric", month: "short" });
  const when = (at: number) => (at >= startOfToday.getTime() ? time(at) : `${dayFormat.format(at)} · ${time(at)}`);
  const href = (next: { range?: Range; status?: OrderStatus | "all" }) => {
    const query = new URLSearchParams({ range: next.range ?? range, status: next.status ?? status });
    return `/app/orders?${query}`;
  };

  return (
    <>
      <PageHeader
        title={t("orders.title")}
        subtitle={
          <span className="flex flex-wrap items-center gap-3">
            {t("orders.summary", { n: num(orders.length), total: money(total) })}
            <LiveRefresh restaurantId={restaurant.id} />
          </span>
        }
      />

      <nav aria-label={t("orders.statusFilter")} className="mb-5 flex flex-wrap items-center gap-2">
        {RANGES.map((value) => (
          <Pill key={value} href={href({ range: value })} active={range === value}>
            {value === "today" ? t("orders.today") : t("orders.range", { n: num(Number(value)) })}
          </Pill>
        ))}
        <span className="mx-1 h-6 w-px bg-line" aria-hidden />
        <Pill href={href({ status: "all" })} active={status === "all"}>
          {t("orders.all")}
        </Pill>
        {ORDER_STATUSES.map((value) => (
          <Pill key={value} href={href({ status: value })} active={status === value}>
            {t(`status.${value}`)}
          </Pill>
        ))}
      </nav>

      <section className="card overflow-hidden">
        <div className="hidden grid-cols-[4.5rem_9rem_5rem_minmax(0,1fr)_6rem_7rem_7rem] gap-3 border-b border-line bg-sand/50 px-5 py-2.5 text-xs font-semibold text-stone md:grid">
          <span>#</span>
          <span>{t("orders.time")}</span>
          <span>{t("orders.tableCol")}</span>
          <span>{t("orders.guest")}</span>
          <span className="text-end">{t("orders.items")}</span>
          <span>{t("orders.status")}</span>
          <span className="text-end">{t("orders.total")}</span>
        </div>
        {orders.length === 0 && <p className="py-16 text-center text-sm text-stone">{t("orders.none")}</p>}
        <ul className="divide-y divide-line">
          {orders.map((order) => (
            <li key={order.id}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-sand/40 md:grid-cols-[4.5rem_9rem_5rem_minmax(0,1fr)_6rem_7rem_7rem] [&::-webkit-details-marker]:hidden">
                  <span className="font-semibold tabular">#{num(order.number)}</span>
                  <span className="text-sm text-stone tabular md:order-none">{when(order.createdAt)}</span>
                  <span className="font-display text-lg font-bold max-md:hidden">{order.tableLabel}</span>
                  <span className="truncate text-sm max-md:col-span-2">
                    <span className="font-display me-2 font-bold md:hidden">{t("common.table", { label: order.tableLabel })} ·</span>
                    {order.guestName ?? <span className="text-stone">{t("orders.anonymous")}</span>}
                  </span>
                  <span className="text-end text-sm tabular max-md:hidden">{num(order.lines.reduce((sum, line) => sum + line.qty, 0))}</span>
                  <span className="flex items-center gap-1.5">
                    <span className={clsx("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_CHIP[order.status])}>{t(`status.${order.status}`)}</span>
                    {order.status === "served" && !order.paid && <span className="text-[0.7rem] font-semibold text-[#a8360f]">{t("orders.unpaid")}</span>}
                  </span>
                  <span className={clsx("text-end font-semibold tabular", order.status === "cancelled" && "text-stone line-through")}>{money(order.total)}</span>
                </summary>
                <div className="grid gap-5 bg-paper/60 px-5 py-4 md:grid-cols-[minmax(0,1fr)_16rem]">
                  <ul className="space-y-2 text-sm">
                    {order.lines.map((line) => (
                      <li key={line.id} className="flex justify-between gap-4">
                        <div>
                          <p className="font-medium">
                            {num(line.qty)}× {pick(line.nameEn, line.nameAr)}
                          </p>
                          {line.options.length > 0 && <p className="text-xs text-stone">{line.options.map((option) => pick(option.nameEn, option.nameAr)).join(" · ")}</p>}
                          {line.note && <p className="text-xs text-stone italic">“{line.note}”</p>}
                        </div>
                        <span className="tabular">{money(line.lineTotal)}</span>
                      </li>
                    ))}
                    {order.note && (
                      <li className="rounded-xl bg-saffron/15 px-3 py-2 text-sm">
                        <span className="font-semibold">{t("orders.note")}: </span>
                        {order.note}
                      </li>
                    )}
                  </ul>
                  <dl className="space-y-1 text-sm">
                    {order.status !== "cancelled" && (
                      <div className="mb-3 flex justify-end">
                        <a href={`/receipt?order=${order.id}`} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-xs">
                          {t("floor.printReceipt")}
                        </a>
                      </div>
                    )}
                    {order.guestPhone && (
                      <div className="mb-3 flex justify-between gap-3">
                        <dt className="text-stone">{t("guest.phone")}</dt>
                        <dd dir="ltr" className="tabular">
                          <a href={`tel:${order.guestPhone}`} className="underline-offset-2 hover:underline">
                            {order.guestPhone}
                          </a>
                        </dd>
                      </div>
                    )}
                    <Row label={t("guest.subtotal")} value={money(order.subtotal)} />
                    <Row label={t("guest.service", { pct: num(restaurant.servicePct) })} value={money(order.service)} />
                    <Row label={t("guest.vat", { pct: num(restaurant.vatPct) })} value={money(order.vat)} />
                    <Row label={t("guest.total")} value={money(order.total)} strong />
                    <p className="pt-2 text-xs text-stone">{order.paid ? t("orders.paid") : order.status === "cancelled" ? t("status.cancelled") : t("orders.unpaid")}</p>
                  </dl>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const Pill = ({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) => (
  <Link
    href={href}
    aria-current={active ? "page" : undefined}
    className={clsx("rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors", active ? "bg-ink text-cream" : "bg-cream text-ink-soft ring-1 ring-line hover:ring-ink/30")}
  >
    {children}
  </Link>
);

const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className={clsx("flex justify-between gap-3", strong && "border-t border-line pt-1.5 font-bold")}>
    <dt className={strong ? undefined : "text-stone"}>{label}</dt>
    <dd className="tabular">{value}</dd>
  </div>
);
