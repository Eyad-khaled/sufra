"use client";

import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { LocaleSwitch } from "@/components/brand/LocaleSwitch";
import { logout } from "@/lib/auth/actions";
import type { Role } from "@/lib/auth/session";
import { useI18n } from "@/lib/i18n/client";
import type { LiveStatus } from "@/lib/use-live";

type StaffBarProps = {
  title: string;
  restaurantName: string;
  role: Role;
  /** Joined by invite link: signing out loses access for good, so ask first. */
  device: boolean;
  status: LiveStatus;
  tone: "dark" | "light";
  children?: ReactNode;
};

export const LiveBadge = ({ status, tone }: { status: LiveStatus; tone: "dark" | "light" }) => {
  const { t } = useI18n();
  const live = status === "live";
  return (
    <span
      role="status"
      className={clsx(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold",
        tone === "dark" ? "bg-white/8 text-cream" : "bg-sand text-ink",
      )}
    >
      <span className={clsx("size-2 rounded-full", live ? "animate-pulse-soft bg-emerald-400" : "bg-amber-400")} />
      {live ? t("common.live") : status === "connecting" ? t("common.connecting") : t("common.reconnecting")}
    </span>
  );
};

export const StaffBar = ({ title, restaurantName, role, device, status, tone, children }: StaffBarProps) => {
  const { t, locale } = useI18n();
  const links = [
    { href: "/kitchen", label: t("kitchen.title"), roles: ["owner", "manager", "kitchen"] },
    { href: "/floor", label: t("floor.title"), roles: ["owner", "manager", "waiter"] },
    { href: "/app", label: t("app.overview"), roles: ["owner", "manager"] },
  ].filter((link) => link.roles.includes(role));

  return (
    <header
      className={clsx(
        "flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3",
        tone === "dark" ? "border-b border-white/8 bg-night text-cream" : "border-b border-line bg-cream text-ink",
      )}
    >
      <div className="flex items-center gap-3">
        <LogoMark className={clsx("size-8", tone === "dark" ? "text-cream [--logo-dish:#120e0b]" : "text-ink")} />
        <div className="leading-tight">
          <p className="font-display text-lg font-extrabold">{title}</p>
          <p className={clsx("text-xs", tone === "dark" ? "text-cream/55" : "text-stone")}>{restaurantName}</p>
        </div>
      </div>
      <LiveBadge status={status} tone={tone} />
      <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
        {children}
        <nav className="flex items-center gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx("rounded-full px-3 py-1.5 text-sm font-medium", tone === "dark" ? "text-cream/70 hover:bg-white/8 hover:text-cream" : "text-stone hover:bg-sand hover:text-ink")}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <LocaleSwitch locale={locale} className={tone === "dark" ? "text-cream/80 hover:bg-white/8" : ""} />
        <form
          action={logout}
          onSubmit={(event) => {
            if (device && !window.confirm(t("staff.signOutDevice"))) event.preventDefault();
          }}
        >
          <button type="submit" className={clsx("rounded-full px-3 py-1.5 text-sm", tone === "dark" ? "text-cream/60 hover:bg-white/8" : "text-stone hover:bg-sand")}>
            {t("common.signOut")}
          </button>
        </form>
      </div>
    </header>
  );
};
