"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";
import type { Order } from "@/lib/menu/types";

const STEPS = ["received", "preparing", "ready", "served"] as const;

const StatusTrack = ({ order }: { order: Order }) => {
  const { t } = useI18n();
  const fillRef = useRef<HTMLSpanElement>(null);
  const current = order.status === "cancelled" ? -1 : STEPS.indexOf(order.status as (typeof STEPS)[number]);

  useEffect(() => {
    if (!fillRef.current) return;
    gsap.to(fillRef.current, { scaleX: Math.max(0, current) / (STEPS.length - 1), duration: 0.9, ease: "expo.out" });
  }, [current]);

  if (order.status === "cancelled") {
    return <p className="mt-3 text-sm font-semibold" style={{ color: "var(--m-accent)" }}>{t("guest.hint.cancelled")}</p>;
  }

  return (
    <div className="mt-4">
      <div className="relative mx-3 h-1 rounded-full" style={{ background: "color-mix(in oklab, var(--m-ink) 14%, transparent)" }}>
        <span ref={fillRef} className="absolute inset-0 origin-left scale-x-0 rounded-full rtl:origin-right" style={{ background: "var(--m-accent)" }} />
        <ol className="absolute inset-x-0 -top-1.5 flex justify-between">
          {STEPS.map((step, index) => (
            <li key={step} className="relative">
              <span
                className={clsx("block size-4 rounded-full border-2 transition-colors duration-500", index === current && order.status !== "served" && "animate-pulse-soft")}
                style={{
                  background: index <= current ? "var(--m-accent)" : "var(--m-surface)",
                  borderColor: index <= current ? "var(--m-accent)" : "color-mix(in oklab, var(--m-ink) 25%, transparent)",
                }}
              />
            </li>
          ))}
        </ol>
      </div>
      <ol className="mt-3 grid grid-cols-4 text-center text-[0.7rem] font-semibold">
        {STEPS.map((step, index) => (
          <li key={step} className={clsx("transition-opacity", index <= current ? "opacity-100" : "opacity-40")}>
            {t(`status.${step}`)}
          </li>
        ))}
      </ol>
      <p className="menu-muted mt-3 text-sm" aria-live="polite">{t(`guest.hint.${order.status}`)}</p>
    </div>
  );
};

type OrdersPanelProps = { orders: Order[]; highlightId: string | null; onClose: () => void; onOrderMore: () => void };

export const OrdersPanel = ({ orders, highlightId, onClose, onOrderMore }: OrdersPanelProps) => {
  const { t, pick, money, num, time } = useI18n();
  return (
    <div className="menu-theme flex min-h-0 flex-1 flex-col" style={{ background: "var(--m-bg)" }}>
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h2 className="menu-display text-2xl">{t("guest.myOrders")}</h2>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="menu-surface flex size-9 items-center justify-center rounded-full">
          <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 pb-4">
        {orders.map((order) => (
          <article
            key={order.id}
            className={clsx("menu-surface menu-radius-lg p-4 transition-shadow", order.id === highlightId && "ring-2")}
            style={order.id === highlightId ? ({ "--tw-ring-color": "var(--m-accent)" } as React.CSSProperties) : undefined}
          >
            <header className="flex items-baseline justify-between">
              <h3 className="menu-display text-xl">{t("common.order", { n: num(order.number) })}</h3>
              <span className="menu-muted text-xs tabular">{time(order.createdAt)}</span>
            </header>
            <StatusTrack order={order} />
            <ul className="menu-line mt-4 space-y-1 border-t pt-3 text-sm">
              {order.lines.map((line) => (
                <li key={line.id} className="flex justify-between gap-3">
                  <span>
                    <span className="font-semibold tabular">{num(line.qty)}×</span> {pick(line.nameEn, line.nameAr)}
                    {line.options.length > 0 && (
                      <span className="menu-muted block text-xs">{line.options.map((option) => pick(option.nameEn, option.nameAr)).join(" · ")}</span>
                    )}
                  </span>
                  <span className="menu-muted shrink-0 tabular">{money(line.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <footer className="menu-line mt-3 flex items-center justify-between border-t pt-3 text-sm">
              <span className="menu-muted">{order.paid ? t("guest.paid") : t("guest.unpaid")}</span>
              <span className="font-bold tabular">{money(order.total)}</span>
            </footer>
          </article>
        ))}
      </div>
      <div className="menu-line shrink-0 border-t px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onOrderMore} className="menu-accent menu-radius h-13 w-full font-semibold transition-transform active:scale-[0.98]">
          {t("guest.orderMore")}
        </button>
      </div>
    </div>
  );
};
