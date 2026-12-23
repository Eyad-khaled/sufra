"use client";

import { useState } from "react";
import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";
import type { RestaurantPublic } from "@/lib/menu/types";
import { ItemArt } from "./ItemArt";
import { Stepper } from "./Stepper";
import type { Cart } from "./use-cart";

export type Identity = { name: string; phone: string; remember: boolean } | null;

type CartPanelProps = {
  cart: Cart;
  restaurant: RestaurantPublic;
  savedIdentity: { name: string; phone: string } | null;
  submitting: boolean;
  error: string | null;
  onSubmit: (args: { note: string; identity: Identity }) => void;
  onClose: () => void;
};

/**
 * Cart → details → send. When guest details are optional the guest chooses
 * between staying anonymous and leaving a name and number; when the
 * restaurant requires them, the form is simply part of checkout.
 */
export const CartPanel = ({ cart, restaurant, savedIdentity, submitting, error, onSubmit, onClose }: CartPanelProps) => {
  const { t, pick, money, num } = useI18n();
  const [step, setStep] = useState<"cart" | "details">("cart");
  const required = restaurant.guestIdentity === "required";
  const [mode, setMode] = useState<"anonymous" | "details">(required || savedIdentity ? "details" : "anonymous");
  const [name, setName] = useState(savedIdentity?.name ?? "");
  const [phone, setPhone] = useState(savedIdentity?.phone ?? "");
  const [remember, setRemember] = useState(true);
  const [note, setNote] = useState("");

  const submit = () => {
    onSubmit({ note, identity: mode === "details" ? { name, phone, remember } : null });
  };

  const header = (
    <div className="flex items-center justify-between px-5 pt-5 pb-3">
      {step === "details" ? (
        <button type="button" onClick={() => setStep("cart")} className="menu-muted -ms-2 flex items-center gap-1 rounded-full px-2 py-1 text-sm">
          <svg viewBox="0 0 16 16" className="size-4 rtl:rotate-180" aria-hidden>
            <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {t("common.back")}
        </button>
      ) : (
        <h2 className="menu-display text-2xl">{t("guest.yourOrder")}</h2>
      )}
      <button type="button" onClick={onClose} aria-label={t("common.close")} className="menu-surface flex size-9 items-center justify-center rounded-full">
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );

  const totals = (
    <dl className="menu-muted space-y-1.5 text-sm">
      <div className="flex justify-between"><dt>{t("guest.subtotal")}</dt><dd className="tabular">{money(cart.totals.subtotal)}</dd></div>
      <div className="flex justify-between"><dt>{t("guest.service", { pct: num(restaurant.servicePct) })}</dt><dd className="tabular">{money(cart.totals.service)}</dd></div>
      <div className="flex justify-between"><dt>{t("guest.vat", { pct: num(restaurant.vatPct) })}</dt><dd className="tabular">{money(cart.totals.vat)}</dd></div>
      <div className="flex justify-between pt-1.5 text-base font-bold" style={{ color: "var(--m-ink)" }}>
        <dt>{t("guest.total")}</dt><dd className="tabular">{money(cart.totals.total)}</dd>
      </div>
    </dl>
  );

  if (cart.count === 0) {
    return (
      <div className="menu-theme flex flex-col" style={{ background: "var(--m-bg)" }}>
        {header}
        <div className="flex flex-col items-center px-8 pt-6 pb-14 text-center">
          <div className="menu-surface flex size-20 items-center justify-center rounded-full">
            <svg viewBox="0 0 32 32" className="size-9 opacity-60" aria-hidden>
              <path d="M5 11h22l-2 15H7zM11 11V8a5 5 0 0110 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="menu-display mt-5 text-xl">{t("guest.emptyCart")}</p>
          <p className="menu-muted mt-1.5 text-sm">{t("guest.emptyCartHint")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="menu-theme flex min-h-0 flex-1 flex-col" style={{ background: "var(--m-bg)" }}>
      {header}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
        {step === "cart" ? (
          <>
            <ul className="menu-line divide-y border-y" style={{ borderColor: "inherit" }}>
              {cart.lines.map(({ line, item, unitPrice, options, soldOut }) => (
                <li key={line.key} className={clsx("menu-line flex gap-3 py-3.5", soldOut && "opacity-50")}>
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl p-1" style={{ background: item.tint ?? "var(--m-surface)" }}>
                    <ItemArt item={item} name={pick(item.nameEn, item.nameAr)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="font-semibold leading-tight">{pick(item.nameEn, item.nameAr)}</p>
                      <p className="shrink-0 text-sm font-semibold tabular">{money(unitPrice * line.qty)}</p>
                    </div>
                    {options.length > 0 && (
                      <p className="menu-muted mt-0.5 text-xs leading-snug">{options.map((option) => pick(option.nameEn, option.nameAr)).join(" · ")}</p>
                    )}
                    {line.note && <p className="menu-muted mt-0.5 text-xs italic">“{line.note}”</p>}
                    {soldOut && <p className="mt-0.5 text-xs font-semibold" style={{ color: "var(--m-accent)" }}>{t("guest.soldOut")}</p>}
                    <div className="mt-2">
                      <Stepper size="sm" value={line.qty} onChange={(qty) => cart.setQty(line.key, qty)} label={t("guest.quantity")} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <label className="mt-5 block">
              <span className="text-sm font-semibold">{t("guest.orderNote")}</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 280))}
                rows={2}
                placeholder={t("guest.orderNotePlaceholder")}
                className="menu-surface menu-radius menu-line mt-2 w-full resize-none border px-3.5 py-2.5 text-sm outline-none placeholder:opacity-50 focus:border-[var(--m-accent)]"
              />
            </label>
            <div className="mt-5">{totals}</div>
          </>
        ) : (
          <div>
            <h2 className="menu-display text-2xl">{t("guest.whoIsThisFor")}</h2>
            <p className="menu-muted mt-1.5 text-sm leading-relaxed">{required ? t("guest.identityRequired") : t("guest.identityOptional")}</p>

            {!required && (
              <div role="radiogroup" className="mt-5 grid grid-cols-2 gap-2">
                {(["anonymous", "details"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={mode === value}
                    onClick={() => setMode(value)}
                    className={clsx(
                      "menu-radius flex flex-col items-start gap-2 border-2 p-3.5 text-start text-sm font-semibold transition-colors",
                      mode === value ? "menu-surface" : "menu-line border-transparent opacity-70",
                    )}
                    style={mode === value ? { borderColor: "var(--m-accent)" } : { background: "color-mix(in oklab, var(--m-surface) 50%, transparent)" }}
                  >
                    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
                      {value === "anonymous" ? (
                        <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 4l16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      ) : (
                        <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      )}
                    </svg>
                    {value === "anonymous" ? t("guest.anonymous") : t("guest.withDetails")}
                  </button>
                ))}
              </div>
            )}

            {mode === "details" && (
              <div className="mt-5 space-y-4">
                <label className="block">
                  <span className="text-sm font-semibold">{t("guest.name")}</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="given-name"
                    maxLength={40}
                    className="menu-surface menu-radius menu-line mt-1.5 h-12 w-full border px-3.5 outline-none focus:border-[var(--m-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-semibold">{t("guest.phone")}</span>
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    dir="ltr"
                    placeholder="010 1234 5678"
                    maxLength={24}
                    className="menu-surface menu-radius menu-line mt-1.5 h-12 w-full border px-3.5 text-start outline-none placeholder:opacity-40 focus:border-[var(--m-accent)] rtl:text-end"
                  />
                  <span className="menu-muted mt-1 block text-xs">{t("guest.phoneHint")}</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm">
                  <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="size-4 accent-[var(--m-accent)]" />
                  {t("guest.remember")}
                </label>
              </div>
            )}

            <div className="menu-surface menu-radius mt-6 p-4">{totals}</div>
            <p className="menu-muted mt-3 text-center text-xs">{t("guest.payAtTable")}</p>
          </div>
        )}
        {error && (
          <p role="alert" className="menu-radius mt-4 border-2 px-4 py-3 text-sm font-medium" style={{ borderColor: "var(--m-accent)" }}>
            {error}
          </p>
        )}
      </div>

      <div className="menu-line shrink-0 border-t px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {step === "cart" ? (
          <button
            type="button"
            onClick={() => setStep("details")}
            className="menu-accent menu-radius flex h-13 w-full items-center justify-between px-5 font-semibold transition-transform active:scale-[0.98]"
          >
            <span>{t("guest.checkout")}</span>
            <span className="tabular">{money(cart.totals.total)}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            className="menu-accent menu-radius flex h-13 w-full items-center justify-center gap-2 font-semibold transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {submitting && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            {submitting ? t("guest.placing") : t("guest.placeOrder")}
          </button>
        )}
      </div>
    </div>
  );
};
