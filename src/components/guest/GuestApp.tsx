"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import gsap from "gsap";
import clsx from "clsx";
import { placeOrder, requestService, submitReview } from "@/app/t/[token]/actions";
import type { GuestSnapshot } from "@/app/api/guest/[token]/route";
import { Sheet } from "@/components/ui/Sheet";
import { I18nProvider, useI18n } from "@/lib/i18n/client";
import { setLocale } from "@/lib/i18n/actions";
import type { Menu, MenuItem, RestaurantPublic, Selections } from "@/lib/menu/types";
import type { Locale } from "@/lib/money";
import { themeVars } from "@/lib/theme";
import { useLive } from "@/lib/use-live";
import { CartPanel, type Identity } from "./CartPanel";
import { ItemDetail } from "./ItemDetail";
import { MenuItemTile } from "./MenuItemTile";
import { OrdersPanel } from "./OrdersPanel";
import { ReviewPanel, type GuestReview } from "./ReviewPanel";
import { useCart } from "./use-cart";

export type GuestAppProps = {
  restaurant: RestaurantPublic;
  menu: Menu;
  table: { label: string; token: string };
  snapshot: GuestSnapshot;
  locale: Locale;
  savedIdentity: { name: string; phone: string } | null;
  /** Brand editor preview: no network, renders inside a phone frame. */
  preview?: { frame: HTMLElement | null };
};

export const GuestApp = (props: GuestAppProps) => {
  const [locale, setLocaleState] = useState(props.locale);
  return (
    <I18nProvider locale={locale} arabicDigits={props.restaurant.arabicDigits}>
      <GuestScreen {...props} onLocale={setLocaleState} />
    </I18nProvider>
  );
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GuestScreen = ({ restaurant, menu, table, snapshot: initialSnapshot, savedIdentity, preview, onLocale }: GuestAppProps & { onLocale: (locale: Locale) => void }) => {
  const i18n = useI18n();
  const { t, pick, money, num, locale, dir } = i18n;
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [itemOpen, setItemOpen] = useState(false);
  const [panel, setPanel] = useState<"cart" | "orders" | "review" | null>(null);
  const [highlightOrder, setHighlightOrder] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const [orderError, setOrderError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState(menu.categories[0]?.id ?? "");

  const rootRef = useRef<HTMLDivElement>(null);
  const cartButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const soldOut = useMemo(() => new Set(snapshot.soldOut), [snapshot.soldOut]);
  const liveMenu = useMemo<Menu>(
    () => ({ ...menu, items: menu.items.map((item) => ({ ...item, available: !soldOut.has(item.id) && (preview ? item.available : true) })) }),
    [menu, soldOut, preview],
  );
  const cart = useCart(table.token, liveMenu, restaurant, !preview);

  /* ---------------------------- Live updates ---------------------------- */

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/guest/${table.token}`, { cache: "no-store" });
    if (response.ok) setSnapshot((await response.json()) as GuestSnapshot);
  }, [table.token]);

  const liveTopic = useMemo(() => (preview ? null : ({ kind: "table", token: table.token }) as const), [preview, table.token]);
  const liveStatus = useLive(liveTopic, refresh);

  /* -------------------------- Category tracking ------------------------- */

  useEffect(() => {
    const root = preview ? rootRef.current : null;
    const sections = rootRef.current?.querySelectorAll<HTMLElement>("[data-category]");
    if (!sections?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        const last = visible[visible.length - 1];
        if (last) setActiveCategory(last.target.getAttribute("data-category") ?? "");
      },
      { root, rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [preview, query, menu.categories]);

  useEffect(() => {
    const chip = navRef.current?.querySelector<HTMLElement>(`[data-chip="${activeCategory}"]`);
    chip?.scrollIntoView({ block: "nearest", inline: "center", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [activeCategory]);

  /* ------------------------------ Actions ------------------------------- */

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 2600);
  };

  const openItem = (item: MenuItem) => {
    setActiveItem(item);
    setItemOpen(true);
  };

  const flyToCart = (origin: HTMLElement | null) => {
    requestAnimationFrame(() => {
      const target = cartButtonRef.current;
      if (!target) return;
      if (!origin || reducedMotion()) {
        gsap.fromTo(target, { scale: 0.94 }, { scale: 1, duration: 0.4, ease: "back.out(3)" });
        return;
      }
      const from = origin.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const dot = document.createElement("div");
      Object.assign(dot.style, {
        position: "fixed",
        left: `${from.left + from.width / 2 - 28}px`,
        top: `${from.top + from.height / 2 - 28}px`,
        width: "56px",
        height: "56px",
        borderRadius: "999px",
        background: "var(--m-accent)",
        zIndex: "80",
        pointerEvents: "none",
      });
      rootRef.current?.appendChild(dot);
      gsap
        .timeline({ onComplete: () => dot.remove() })
        .to(dot, {
          x: to.left + to.width / 2 - (from.left + from.width / 2),
          y: to.top + to.height / 2 - (from.top + from.height / 2),
          scale: 0.3,
          duration: 0.6,
          ease: "power2.in",
        })
        .to(dot, { opacity: 0, duration: 0.1 })
        .fromTo(target, { scale: 1.06 }, { scale: 1, duration: 0.45, ease: "back.out(4)" }, "-=0.1");
    });
  };

  const addToCart = ({ qty, selections, note, origin }: { qty: number; selections: Selections; note: string; origin: HTMLElement | null }) => {
    if (!activeItem) return;
    cart.add(activeItem.id, qty, selections, note);
    setItemOpen(false);
    flyToCart(origin);
  };

  const errorMessage = (error: string, itemNames?: string) => {
    if (error === "unavailable") return t("guest.err.unavailable", { item: itemNames ?? "" });
    if (error === "name") return t("guest.err.name");
    if (error === "phone") return t("guest.err.phone");
    if (error === "empty") return t("guest.err.empty");
    if (error === "invalid") return t("guest.err.invalid");
    if (error === "bad-table") return t("guest.badTable");
    if (error === "not-live") return t("guest.notLiveHint");
    return t("guest.err.generic");
  };

  const submitOrder = ({ note, identity }: { note: string; identity: Identity }) => {
    if (preview) {
      showToast(pick("Preview only: orders are off here.", "معاينة بس: الطلب مقفول هنا."));
      return;
    }
    setOrderError(null);
    startSubmit(async () => {
      const result = await placeOrder({
        token: table.token,
        note,
        identity,
        lines: cart.lines.map(({ line }) => ({ itemId: line.itemId, qty: line.qty, selections: line.selections, note: line.note })),
      }).catch(() => ({ ok: false as const, error: "generic" as const }));
      if (result.ok) {
        cart.clear();
        setHighlightOrder(result.orderId);
        setPanel("orders");
        await refresh();
        showToast(t("guest.placed"));
        return;
      }
      if (result.error === "unavailable") {
        const names = result.itemIds
          .map((id) => menu.items.find((item) => item.id === id))
          .filter((item): item is MenuItem => !!item)
          .map((item) => pick(item.nameEn, item.nameAr))
          .join("، ");
        cart.removeItems(result.itemIds);
        await refresh();
        setOrderError(errorMessage("unavailable", names));
        return;
      }
      setOrderError(errorMessage(result.error));
    });
  };

  const callService = async (kind: "waiter" | "bill") => {
    if (preview) return;
    if (!restaurant.live) {
      showToast(t("guest.notLiveHint"));
      return;
    }
    setSnapshot((current) => ({ ...current, requests: [...new Set([...current.requests, kind])] }));
    await requestService(table.token, kind);
    showToast(kind === "waiter" ? t("guest.waiterOnWay") : t("guest.billOnWay"));
    // While the bill is on its way: a good moment to ask how the visit went.
    if (kind === "bill" && snapshot.canReview && !snapshot.review) window.setTimeout(() => setPanel("review"), 1200);
  };

  const sendReview = async (review: GuestReview) => {
    const result = await submitReview(table.token, review.rating, review.comment);
    if (result.ok) setSnapshot((current) => ({ ...current, review }));
    return result.ok;
  };

  const switchLocale = () => {
    const next = locale === "ar" ? "en" : "ar";
    onLocale(next);
    if (!preview) void setLocale(next);
  };

  /* ------------------------------- Render ------------------------------- */

  const normalisedQuery = query.trim().toLowerCase();
  const results = normalisedQuery
    ? liveMenu.items.filter((item) => `${item.nameEn} ${item.nameAr} ${item.descEn} ${item.descAr}`.toLowerCase().includes(normalisedQuery))
    : null;
  const inCart = (itemId: string) => cart.lines.filter((entry) => entry.line.itemId === itemId).reduce((sum, entry) => sum + entry.line.qty, 0);
  const layout = restaurant.theme.layout;
  const activeOrders = snapshot.orders.filter((order) => order.status !== "served" && order.status !== "cancelled");
  const name = pick(restaurant.nameEn, restaurant.nameAr);

  const grid = (items: MenuItem[]) => (
    <div className={clsx(layout === "cards" ? "grid grid-cols-2 gap-3" : layout === "poster" ? "space-y-3" : "")}>
      {items.map((item, index) => (
        <MenuItemTile key={item.id} item={item} layout={layout} index={index} inCart={inCart(item.id)} onOpen={openItem} />
      ))}
    </div>
  );

  return (
    <div
      ref={rootRef}
      dir={dir}
      lang={locale}
      style={themeVars(restaurant.theme)}
      className={clsx("menu-theme relative", preview ? "h-full overflow-y-auto overscroll-contain no-scrollbar" : "min-h-dvh")}
    >
      {/* Header */}
      <header className={clsx("relative overflow-hidden px-5 pt-5 pb-7", `tex-${restaurant.theme.texture}`)} style={{ color: "var(--m-ink)" }}>
        <div className="flex items-center justify-between gap-3">
          <span className="menu-surface inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
            <span className={clsx("size-2 rounded-full", liveStatus === "reconnecting" ? "bg-amber-500" : "bg-emerald-500", !preview && "animate-pulse-soft")} />
            {t("common.table", { label: table.label })}
          </span>
          <div className="flex items-center gap-2">
            {snapshot.orders.length > 0 && (
              <button type="button" onClick={() => setPanel("orders")} className="menu-surface relative rounded-full px-3 py-1.5 text-xs font-semibold">
                {t("guest.myOrders")}
                {activeOrders.length > 0 && (
                  <span className="menu-accent absolute -end-1 -top-1 flex size-4.5 items-center justify-center rounded-full text-[0.6rem]">{num(activeOrders.length)}</span>
                )}
              </button>
            )}
            <button type="button" onClick={switchLocale} className="menu-surface rounded-full px-3 py-1.5 text-xs font-semibold" lang={locale === "ar" ? "en" : "ar"}>
              {t("common.language")}
            </button>
          </div>
        </div>

        <h1 className="menu-display mt-8 text-[clamp(2.6rem,13vw,3.6rem)] leading-[0.9]">{name}</h1>
        <p className="menu-muted mt-3 max-w-[30ch] text-[0.95rem] leading-snug">{pick(restaurant.taglineEn, restaurant.taglineAr)}</p>
        {savedIdentity && <p className="mt-2 text-sm font-semibold">{t("guest.hello", { name: savedIdentity.name })}</p>}

        {!restaurant.live && !preview && (
          <div className="menu-surface menu-radius mt-5 px-4 py-3 text-sm">
            <p className="font-semibold">{t("guest.notLive")}</p>
            <p className="menu-muted mt-0.5">{t("guest.notLiveHint")}</p>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2">
          {(["waiter", "bill"] as const).map((kind) => {
            const pending = snapshot.requests.includes(kind);
            return (
              <button
                key={kind}
                type="button"
                onClick={() => void callService(kind)}
                disabled={pending}
                className={clsx("menu-radius flex items-center justify-center gap-2 border px-3 py-3 text-sm font-semibold transition-all active:scale-[0.97]", pending ? "menu-accent border-transparent" : "menu-line")}
                style={pending ? undefined : { background: "color-mix(in oklab, var(--m-surface) 70%, transparent)" }}
              >
                <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
                  {kind === "waiter" ? (
                    <path d="M10 3a1.5 1.5 0 011.5 1.5V5a6 6 0 015.5 6H3a6 6 0 015.5-6v-.5A1.5 1.5 0 0110 3zM2 14h16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  ) : (
                    <path d="M5 2h10v16l-2.5-1.5L10 18l-2.5-1.5L5 18zM8 7h4M8 10.5h4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
                  )}
                </svg>
                {pending ? (kind === "waiter" ? t("guest.waiterOnWay") : t("guest.billOnWay")) : kind === "waiter" ? t("guest.callWaiter") : t("guest.askBill")}
              </button>
            );
          })}
        </div>
        {snapshot.canReview && !preview && (
          <button type="button" onClick={() => setPanel("review")} className="menu-muted mt-3 flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z" fill={snapshot.review ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
            {snapshot.review ? t("review.edit") : t("review.open")}
          </button>
        )}
      </header>

      {/* Category nav + search */}
      <div className="sticky top-0 z-30 border-b backdrop-blur-md menu-line" style={{ background: "color-mix(in oklab, var(--m-bg) 88%, transparent)" }}>
        <div className="px-5 pt-3">
          <label className="menu-surface menu-radius flex h-11 items-center gap-2 px-3.5">
            <svg viewBox="0 0 20 20" className="size-4 shrink-0 opacity-60" aria-hidden>
              <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("guest.search")}
              aria-label={t("guest.search")}
              className="w-full bg-transparent text-sm outline-none placeholder:opacity-55"
            />
          </label>
        </div>
        {!results && (
          <nav ref={navRef} aria-label={t("guest.menu")} className="no-scrollbar flex gap-1.5 overflow-x-auto px-5 py-3">
            {menu.categories.map((category) => {
              const active = category.id === activeCategory;
              return (
                <button
                  key={category.id}
                  type="button"
                  data-chip={category.id}
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    setActiveCategory(category.id);
                    rootRef.current?.querySelector(`[data-category="${category.id}"]`)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
                  }}
                  className={clsx("shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-300", active ? "menu-accent" : "menu-surface")}
                >
                  {pick(category.nameEn, category.nameAr)}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Menu */}
      <main className="px-5 pt-5 pb-36">
        {results ? (
          results.length > 0 ? (
            grid(results)
          ) : (
            <p className="menu-muted py-16 text-center">{t("guest.noResults", { q: query.trim() })}</p>
          )
        ) : (
          menu.categories.map((category) => {
            const items = liveMenu.items.filter((item) => item.categoryId === category.id);
            if (items.length === 0) return null;
            return (
              <section key={category.id} data-category={category.id} className="scroll-mt-36 pb-8" aria-labelledby={`cat-${category.id}`}>
                <h2 id={`cat-${category.id}`} className="menu-display mb-4 flex items-baseline gap-3 text-[1.7rem]">
                  {pick(category.nameEn, category.nameAr)}
                  <span className="menu-muted text-sm font-normal tabular">{num(items.length)}</span>
                </h2>
                {grid(items)}
              </section>
            );
          })
        )}
        <p className="menu-muted pt-6 text-center text-xs opacity-70">{t("guest.poweredBy")}</p>
      </main>

      {/* Cart bar */}
      <div className={clsx(preview ? "sticky" : "fixed", "inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none")}>
        <div className="mx-auto max-w-xl space-y-2">
          {activeOrders.length > 0 && cart.count === 0 && (
            <button
              type="button"
              onClick={() => setPanel("orders")}
              className="menu-surface menu-radius pointer-events-auto flex w-full items-center justify-between px-4 py-3 text-sm font-semibold shadow-lg"
            >
              <span className="flex items-center gap-2">
                <span className="size-2 animate-pulse-soft rounded-full" style={{ background: "var(--m-accent)" }} />
                {t("common.order", { n: num(activeOrders[0]!.number) })} · {t(`status.${activeOrders[0]!.status}`)}
              </span>
              <span className="menu-muted">{t("guest.trackOrder")}</span>
            </button>
          )}
          {cart.count > 0 && (
            <button
              ref={cartButtonRef}
              type="button"
              onClick={() => setPanel("cart")}
              className="menu-accent menu-radius pointer-events-auto flex h-14 w-full items-center gap-3 px-4 font-semibold shadow-[0_12px_30px_-10px_rgb(0_0_0/0.45)]"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-black/15 text-sm tabular">{num(cart.count)}</span>
              <span className="flex-1 text-start">{t("guest.viewOrder")}</span>
              <span className="tabular">{money(cart.totals.subtotal)}</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div role="status" className={clsx(preview ? "absolute" : "fixed", "inset-x-0 top-4 z-[60] flex justify-center px-4")}>
          <p className="rounded-full bg-black/85 px-4 py-2 text-sm font-medium text-white shadow-lg">{toast}</p>
        </div>
      )}

      <Sheet open={itemOpen} onClose={() => setItemOpen(false)} label={activeItem ? pick(activeItem.nameEn, activeItem.nameAr) : ""} container={preview?.frame} className="rounded-t-[1.75rem]">
        <div dir={dir} lang={locale} style={themeVars(restaurant.theme)} className="flex min-h-0 flex-1 flex-col">
          {activeItem && <ItemDetail key={activeItem.id} item={activeItem} groups={menu.groups} onAdd={addToCart} onClose={() => setItemOpen(false)} />}
        </div>
      </Sheet>

      <Sheet open={panel === "cart"} onClose={() => setPanel(null)} label={t("guest.yourOrder")} container={preview?.frame} className="rounded-t-[1.75rem]">
        <div dir={dir} lang={locale} style={themeVars(restaurant.theme)} className="flex min-h-0 flex-1 flex-col">
          <CartPanel
            key={panel === "cart" ? "open" : "closed"}
            cart={cart}
            restaurant={restaurant}
            savedIdentity={savedIdentity}
            submitting={submitting}
            error={orderError}
            onSubmit={submitOrder}
            onClose={() => setPanel(null)}
          />
        </div>
      </Sheet>

      <Sheet open={panel === "review"} onClose={() => setPanel(null)} label={t("review.title")} container={preview?.frame} className="rounded-t-[1.75rem]">
        <div dir={dir} lang={locale} style={themeVars(restaurant.theme)} className="flex min-h-0 flex-1 flex-col">
          {panel === "review" && <ReviewPanel initial={snapshot.review} onSubmit={sendReview} onClose={() => setPanel(null)} />}
        </div>
      </Sheet>

      <Sheet open={panel === "orders"} onClose={() => setPanel(null)} label={t("guest.myOrders")} container={preview?.frame} className="rounded-t-[1.75rem]">
        <div dir={dir} lang={locale} style={themeVars(restaurant.theme)} className="flex min-h-0 flex-1 flex-col">
          <OrdersPanel orders={snapshot.orders} highlightId={highlightOrder} onClose={() => setPanel(null)} onOrderMore={() => setPanel(null)} />
        </div>
      </Sheet>
    </div>
  );
};
