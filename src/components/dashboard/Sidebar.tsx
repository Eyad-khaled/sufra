"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Logo } from "@/components/brand/Logo";
import { LocaleSwitch } from "@/components/brand/LocaleSwitch";
import { logout } from "@/lib/auth/actions";
import type { Membership } from "@/lib/auth/session";
import { useI18n } from "@/lib/i18n/client";
import { resetDemo, switchRestaurant } from "@/lib/owner-actions";
import type { MessageKey } from "@/lib/i18n/messages";

type SidebarProps = {
  userName: string;
  restaurantId: string;
  memberships: Membership[];
  guestMenuHref: string | null;
  isDemo: boolean;
  /** Restaurants waiting for approval; null hides the admin link (not on the Sufra team). */
  adminWaiting: number | null;
};

const ICONS: Record<string, string> = {
  overview: "M3 13h4v7H3zM10 8h4v12h-4zM17 3h4v17h-4z",
  orders: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  menu: "M4 5h16M4 12h16M4 19h10",
  tables: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM18 18h2v2h-2z",
  brand: "M12 3a9 9 0 100 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 004-4c0-4.4-4-8-9-8zM7.5 11a1 1 0 100-2 1 1 0 000 2zM12 7.5a1 1 0 100-2 1 1 0 000 2zM16.5 11a1 1 0 100-2 1 1 0 000 2z",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  reviews: "M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z",
  staff: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 14a6 6 0 014 7",
  kitchen: "M4 10h16v3a8 8 0 01-16 0zM8 6c0-1 1-1 1-2M12 6c0-1 1-1 1-2M16 6c0-1 1-1 1-2",
  floor: "M12 4a2 2 0 012 2v.3A7 7 0 0119 13H5a7 7 0 015-6.7V6a2 2 0 012-2zM3 17h18",
  admin: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  guest: "M8 2.5h8a2 2 0 012 2v15a2 2 0 01-2 2H8a2 2 0 01-2-2v-15a2 2 0 012-2zM10.5 18.5h3",
};

const Icon = ({ name }: { name: string }) => (
  <svg viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden>
    <path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const NAV: { href: string; key: MessageKey; icon: string }[] = [
  { href: "/app", key: "app.overview", icon: "overview" },
  { href: "/app/orders", key: "app.orders", icon: "orders" },
  { href: "/app/menu", key: "app.menu", icon: "menu" },
  { href: "/app/tables", key: "app.tables", icon: "tables" },
  { href: "/app/reviews", key: "app.reviews", icon: "reviews" },
  { href: "/app/staff", key: "app.staff", icon: "staff" },
  { href: "/app/brand", key: "app.brand", icon: "brand" },
  { href: "/app/settings", key: "app.settings", icon: "settings" },
];

export const Sidebar = ({ userName, restaurantId, memberships, guestMenuHref, isDemo, adminWaiting }: SidebarProps) => {
  const { t, locale, pick } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = memberships.find((membership) => membership.restaurantId === restaurantId);

  const linkClass = (active: boolean) =>
    clsx(
      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
      active ? "bg-ink text-cream" : "text-ink-soft hover:bg-sand hover:text-ink",
    );

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden print:hidden">
        <Logo />
        <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="btn-outline px-3 py-1.5">
          {open ? t("common.close") : t("app.menu")}
        </button>
      </div>

      <aside
        className={clsx(
          "z-20 flex-col gap-6 overflow-y-auto border-line bg-paper px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:border-e print:hidden",
          open ? "flex border-b" : "hidden",
        )}
      >
        <Link href="/app" className="hidden px-2 lg:block" aria-label="Sufra">
          <Logo />
        </Link>

        <form action={switchRestaurant} className="rounded-2xl bg-cream p-2 ring-1 ring-line">
          <label className="sr-only" htmlFor="restaurant-switch">{t("app.switchRestaurant")}</label>
          <div className="flex items-center gap-2">
            <select
              id="restaurant-switch"
              name="restaurantId"
              defaultValue={restaurantId}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
              className="w-full truncate rounded-lg bg-transparent px-2 py-1.5 text-sm font-semibold outline-none"
            >
              {memberships.map((membership) => (
                <option key={membership.restaurantId} value={membership.restaurantId}>
                  {pick(membership.nameEn, membership.nameAr)}
                </option>
              ))}
            </select>
          </div>
          {isDemo && <p className="px-2 pb-1 text-[0.7rem] font-semibold text-saffron-deep">{t("common.demoBadge")}</p>}
        </form>

        <nav aria-label={t("app.manage")} className="space-y-0.5">
          {NAV.map((item) => {
            const active = item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={linkClass(active)} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                <Icon name={item.icon} />
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div>
          <p className="px-3 pb-1.5 text-[0.7rem] font-semibold tracking-wider text-stone uppercase rtl:tracking-normal">{t("app.screens")}</p>
          <div className="space-y-0.5">
            <Link href="/kitchen" className={linkClass(false)}>
              <Icon name="kitchen" />
              {t("app.kitchen")}
            </Link>
            <Link href="/floor" className={linkClass(false)}>
              <Icon name="floor" />
              {t("app.floor")}
            </Link>
            {adminWaiting !== null && (
              <Link href="/admin" className={linkClass(false)}>
                <Icon name="admin" />
                {t("app.admin")}
                {adminWaiting > 0 && (
                  <span className="ms-auto rounded-full bg-saffron px-2 py-0.5 text-xs font-bold text-ink tabular" aria-label={t("app.adminWaiting", { count: adminWaiting })}>
                    {adminWaiting}
                  </span>
                )}
              </Link>
            )}
            {guestMenuHref && (
              <a href={guestMenuHref} target="_blank" rel="noreferrer" className={linkClass(false)}>
                <Icon name="guest" />
                {t("app.openGuestMenu")}
                <svg viewBox="0 0 16 16" className="ms-auto size-3.5 opacity-50 rtl:-scale-x-100" aria-hidden>
                  <path d="M6 3h7v7M13 3L4 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </a>
            )}
          </div>
        </div>

        <div className="mt-auto space-y-3">
          {isDemo && (
            <form
              action={resetDemo}
              onSubmit={(event) => {
                if (!window.confirm(t("app.resetDemoHint"))) event.preventDefault();
              }}
            >
              <button type="submit" className="w-full rounded-xl border border-dashed border-line px-3 py-2 text-start text-xs text-stone hover:border-ink/30 hover:text-ink">
                {t("app.resetDemo")}
              </button>
            </form>
          )}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-sand/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{userName}</p>
              <p className="truncate text-xs text-stone">{current ? t(`auth.role.${current.role === "manager" ? "owner" : current.role}`) : ""}</p>
            </div>
            <LocaleSwitch locale={locale} className="text-xs" />
          </div>
          <form action={logout}>
            <button type="submit" className="w-full rounded-xl px-3 py-2 text-start text-sm text-stone hover:bg-sand hover:text-ink">
              {t("common.signOut")}
            </button>
          </form>
        </div>
      </aside>
    </>
  );
};
