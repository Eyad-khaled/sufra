"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import gsap from "gsap";
import clsx from "clsx";
import type { StaffSnapshot } from "@/app/api/staff/live/route";
import { Sheet } from "@/components/ui/Sheet";
import type { Role } from "@/lib/auth/session";
import { I18nProvider, useI18n } from "@/lib/i18n/client";
import type { MenuCategory, Order, OrderStatus } from "@/lib/menu/types";
import type { Locale } from "@/lib/money";
import { setItemAvailable, setOrderStatus } from "@/lib/staff-actions";
import { StaffBar } from "./StaffBar";
import { playChime, useNow, useStaffLive } from "./use-staff-live";

type KitchenItem = { id: string; nameEn: string; nameAr: string; categoryId: string };

type KitchenBoardProps = {
  locale: Locale;
  arabicDigits: boolean;
  restaurantName: string;
  role: Role;
  device: boolean;
  initial: StaffSnapshot;
  items: KitchenItem[];
  categories: MenuCategory[];
};

export const KitchenBoard = (props: KitchenBoardProps) => (
  <I18nProvider locale={props.locale} arabicDigits={props.arabicDigits}>
    <Board {...props} />
  </I18nProvider>
);

const COLUMNS: { status: "received" | "preparing" | "ready"; next: OrderStatus; prev: OrderStatus | null }[] = [
  { status: "received", next: "preparing", prev: null },
  { status: "preparing", next: "ready", prev: "received" },
  { status: "ready", next: "served", prev: "preparing" },
];

const SOUND_KEY = "sufra:kitchen-sound";

const Board = ({ restaurantName, role, device, initial, items, categories }: KitchenBoardProps) => {
  const { t, num, pick, dir } = useI18n();
  const audio = useRef<AudioContext | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [askSound, setAskSound] = useState(false);
  const [soldOutOpen, setSoldOutOpen] = useState(false);
  const [, startTransition] = useTransition();
  const now = useNow(10_000);

  const onEvent = useCallback((event: { type: string }) => {
    if (event.type === "order.created" && audio.current && audio.current.state === "running") playChime(audio.current);
  }, []);
  const { snapshot, setSnapshot, refresh, status } = useStaffLive(initial, onEvent);

  useEffect(() => {
    // Browsers only allow sound after a tap, so ask once per device.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a device preference after mount
    setAskSound(window.localStorage.getItem(SOUND_KEY) !== "off");
  }, []);

  const enableSound = () => {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    playChime(audio.current);
    setSoundOn(true);
    setAskSound(false);
    window.localStorage.setItem(SOUND_KEY, "on");
  };

  const disableSound = () => {
    void audio.current?.suspend();
    setSoundOn(false);
    setAskSound(false);
    window.localStorage.setItem(SOUND_KEY, "off");
  };

  const move = (order: Order, next: OrderStatus) => {
    setSnapshot((current) => ({
      ...current,
      orders: current.orders
        .map((candidate) => (candidate.id === order.id ? { ...candidate, status: next, updatedAt: Date.now() } : candidate))
        .filter((candidate) => candidate.status !== "cancelled"),
    }));
    startTransition(async () => {
      const result = await setOrderStatus(order.id, next);
      if (!result.ok) await refresh();
    });
  };

  const toggleItem = (itemId: string, available: boolean) => {
    setSnapshot((current) => ({
      ...current,
      soldOut: available ? current.soldOut.filter((id) => id !== itemId) : [...current.soldOut, itemId],
    }));
    startTransition(async () => {
      const result = await setItemAvailable(itemId, available);
      if (!result.ok) await refresh();
    });
  };

  const kitchenOrders = snapshot.orders.filter((order) => order.status !== "served");
  const waits = kitchenOrders.map((order) => (now - order.createdAt) / 60_000);
  const avgWait = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;

  return (
    <div dir={dir} className="flex min-h-dvh flex-col bg-night text-cream">
      <StaffBar title={t("kitchen.title")} restaurantName={restaurantName} role={role} device={device} status={status} tone="dark">
        <span className="rounded-full bg-white/8 px-3 py-1 text-xs font-semibold tabular">{t("kitchen.openOrders", { n: num(kitchenOrders.length) })}</span>
        <span className="rounded-full bg-white/8 px-3 py-1 text-xs font-semibold tabular">{t("kitchen.avgWait", { n: num(avgWait) })}</span>
        <button
          type="button"
          onClick={() => setSoldOutOpen(true)}
          className="rounded-full bg-white/8 px-3 py-1.5 text-xs font-semibold hover:bg-white/15"
        >
          {t("guest.soldOut")} · {num(snapshot.soldOut.length)}
        </button>
        <button
          type="button"
          onClick={soundOn ? disableSound : enableSound}
          aria-pressed={soundOn}
          className={clsx("rounded-full px-3 py-1.5 text-xs font-semibold", soundOn ? "bg-saffron text-ink" : "bg-white/8 hover:bg-white/15")}
        >
          {soundOn ? t("kitchen.soundOn") : t("kitchen.soundOff")}
        </button>
      </StaffBar>

      <main className="grid flex-1 gap-4 p-4 lg:grid-cols-3">
        {COLUMNS.map((column) => {
          const orders = snapshot.orders.filter((order) => order.status === column.status);
          return (
            <section key={column.status} aria-labelledby={`col-${column.status}`} className="flex min-h-0 flex-col rounded-3xl bg-dusk/70 p-3">
              <h2 id={`col-${column.status}`} className="flex items-center justify-between px-2 pt-1 pb-3">
                <span className="font-display text-xl font-bold">{t(`kitchen.col.${column.status}`)}</span>
                <span
                  className={clsx(
                    "flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-sm font-bold tabular",
                    column.status === "received" && orders.length > 0 ? "bg-saffron text-ink" : "bg-white/10",
                  )}
                >
                  {num(orders.length)}
                </span>
              </h2>
              <div className="flex-1 space-y-3 overflow-y-auto lg:max-h-[calc(100dvh-9rem)]">
                {orders.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm text-cream/35">{t("kitchen.empty")}</p>
                ) : (
                  orders.map((order) => (
                    <Ticket
                      key={order.id}
                      order={order}
                      now={now}
                      onNext={() => move(order, column.next)}
                      onPrev={column.prev ? () => move(order, column.prev!) : undefined}
                      onCancel={column.status === "received" ? () => move(order, "cancelled") : undefined}
                      nextLabel={column.status === "received" ? t("kitchen.start") : column.status === "preparing" ? t("kitchen.ready") : t("kitchen.served")}
                    />
                  ))
                )}
              </div>
            </section>
          );
        })}
      </main>

      {askSound && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-night/80 p-6 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-dusk p-7 text-center shadow-2xl ring-1 ring-white/10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-saffron text-ink">
              <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
                <path d="M6 17V11a6 6 0 1112 0v6l1.5 2h-15zM10 21h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
            </span>
            <h2 className="font-display mt-5 text-2xl font-bold">{t("kitchen.startService")}</h2>
            <p className="mt-2 text-sm text-cream/65">{t("kitchen.startServiceHint")}</p>
            <button type="button" onClick={enableSound} className="mt-6 w-full rounded-full bg-saffron py-3 font-semibold text-ink">
              {t("kitchen.startService")}
            </button>
            <button type="button" onClick={disableSound} className="mt-2 w-full rounded-full py-2.5 text-sm text-cream/60 hover:bg-white/5">
              {t("kitchen.soundOff")}
            </button>
          </div>
        </div>
      )}

      <Sheet open={soldOutOpen} onClose={() => setSoldOutOpen(false)} label={t("guest.soldOut")} side="end" className="bg-dusk text-cream">
        <div dir={dir} className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="font-display text-xl font-bold">{t("menuEditor.available")}</h2>
            <button type="button" onClick={() => setSoldOutOpen(false)} className="rounded-full px-3 py-1 text-sm text-cream/60 hover:bg-white/8">
              {t("common.close")}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-3">
            {categories.map((category) => (
              <div key={category.id} className="py-2">
                <h3 className="pb-1 text-xs font-semibold tracking-wide text-cream/45 uppercase rtl:tracking-normal">{pick(category.nameEn, category.nameAr)}</h3>
                {items
                  .filter((item) => item.categoryId === category.id)
                  .map((item) => {
                    const available = !snapshot.soldOut.includes(item.id);
                    return (
                      <label key={item.id} className="flex items-center justify-between gap-3 border-b border-white/5 py-2.5">
                        <span className={clsx("text-sm", !available && "text-cream/40 line-through")}>{pick(item.nameEn, item.nameAr)}</span>
                        <input
                          type="checkbox"
                          role="switch"
                          checked={available}
                          onChange={(event) => toggleItem(item.id, event.target.checked)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className="relative h-6 w-11 shrink-0 rounded-full bg-white/15 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-saffron after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-cream after:transition-transform peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
                        />
                      </label>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
};

type TicketProps = {
  order: Order;
  now: number;
  nextLabel: string;
  onNext: () => void;
  onPrev?: () => void;
  onCancel?: () => void;
};

const Ticket = ({ order, now, nextLabel, onNext, onPrev, onCancel }: TicketProps) => {
  const { t, num, pick } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const minutes = Math.max(0, Math.floor((now - order.createdAt) / 60_000));
  const urgency = order.status === "ready" ? "ready" : minutes >= 18 ? "late" : minutes >= 10 ? "warn" : "fresh";

  // Fresh tickets drop in with a glow so a busy cook notices them.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const isNew = Date.now() - order.createdAt < 8_000 && order.status === "received";
    gsap.fromTo(
      element,
      { y: isNew ? -28 : 10, opacity: 0, boxShadow: isNew ? "0 0 0 4px rgb(242 165 22 / 0.9)" : "0 0 0 0 rgb(242 165 22 / 0)" },
      { y: 0, opacity: 1, boxShadow: "0 0 0 0 rgb(242 165 22 / 0)", duration: isNew ? 1.6 : 0.4, ease: "expo.out" },
    );
  }, [order.createdAt, order.status]);

  return (
    <article ref={ref} className="overflow-hidden rounded-2xl bg-cream text-ink shadow-lg">
      <header
        className={clsx(
          "flex items-center justify-between gap-2 px-4 py-2.5",
          urgency === "late" && "bg-ember text-cream",
          urgency === "warn" && "bg-saffron text-ink",
          urgency === "fresh" && "bg-sand",
          urgency === "ready" && "bg-olive text-cream",
        )}
      >
        <div className="flex items-baseline gap-2">
          <span className="font-display text-2xl leading-none font-extrabold">{t("common.table", { label: order.tableLabel })}</span>
          <span className="text-xs font-semibold opacity-70 tabular">#{num(order.number)}</span>
        </div>
        <span className="flex items-center gap-1.5 text-sm font-bold tabular">
          {urgency === "late" && <span className="rounded bg-black/20 px-1.5 text-[0.65rem] uppercase">{t("kitchen.late")}</span>}
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
            <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M8 4.5V8l2.2 1.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {t("common.minutes", { n: num(minutes) })}
        </span>
      </header>

      <div className="px-4 py-3">
        {order.guestName && <p className="mb-2 text-xs font-semibold text-stone">{order.guestName}</p>}
        <ul className="space-y-2">
          {order.lines.map((line) => (
            <li key={line.id} className="flex gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink text-sm font-bold text-cream tabular">{num(line.qty)}</span>
              <div className="min-w-0 pt-0.5">
                <p className="font-semibold leading-tight">{pick(line.nameEn, line.nameAr)}</p>
                {line.options.length > 0 && (
                  <p className="mt-0.5 text-[0.8rem] leading-snug text-ink-soft">{line.options.map((option) => pick(option.nameEn, option.nameAr)).join(" · ")}</p>
                )}
                {line.note && <p className="mt-1 rounded-md bg-saffron/25 px-2 py-0.5 text-[0.8rem] font-medium">“{line.note}”</p>}
              </div>
            </li>
          ))}
        </ul>
        {order.note && <p className="mt-3 rounded-lg border-2 border-dashed border-ember/50 px-3 py-2 text-sm font-medium">{order.note}</p>}
      </div>

      <footer className="flex items-center gap-2 border-t border-line px-3 py-2.5">
        {onPrev && (
          <button type="button" onClick={onPrev} className="rounded-full px-3 py-2 text-xs font-semibold text-stone hover:bg-sand">
            {t("kitchen.undo")}
          </button>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t("kitchen.cancel") + "?")) onCancel();
            }}
            className="rounded-full px-3 py-2 text-xs font-semibold text-ember hover:bg-ember/10"
          >
            {t("kitchen.cancel")}
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          className={clsx(
            "ms-auto rounded-full px-5 py-2.5 text-sm font-bold transition-transform active:scale-95",
            order.status === "ready" ? "bg-olive text-cream" : "bg-ink text-cream",
          )}
        >
          {nextLabel}
        </button>
      </footer>
    </article>
  );
};
