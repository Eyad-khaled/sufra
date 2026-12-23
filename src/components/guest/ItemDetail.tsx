"use client";

import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";
import { defaultSelections, priceLine } from "@/lib/menu/pricing";
import type { MenuItem, MenuOptionGroup, Selections } from "@/lib/menu/types";
import { ItemArt } from "./ItemArt";
import { TagList } from "./TagList";
import { Stepper } from "./Stepper";

type ItemDetailProps = {
  item: MenuItem;
  groups: Record<string, MenuOptionGroup>;
  onAdd: (args: { qty: number; selections: Selections; note: string; origin: HTMLElement | null }) => void;
  onClose: () => void;
};

/** Everything inside the item sheet. Remounted per item, so state starts fresh. */
export const ItemDetail = ({ item, groups, onAdd, onClose }: ItemDetailProps) => {
  const { t, pick, money, num } = useI18n();
  const [selections, setSelections] = useState<Selections>(() => defaultSelections(item, groups));
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const artRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => priceLine(item, groups, selections), [item, groups, selections]);
  const unitPrice = result.ok ? result.line.unitPrice : item.price;
  const name = pick(item.nameEn, item.nameAr);

  const toggle = (group: MenuOptionGroup, optionId: string) => {
    setSelections((current) => {
      const chosen = current[group.id] ?? [];
      if (group.max === 1) return { ...current, [group.id]: chosen[0] === optionId && group.min === 0 ? [] : [optionId] };
      if (chosen.includes(optionId)) return { ...current, [group.id]: chosen.filter((id) => id !== optionId) };
      if (chosen.length >= group.max) return current;
      return { ...current, [group.id]: [...chosen, optionId] };
    });
  };

  const ruleLabel = (group: MenuOptionGroup) => {
    if (group.min === 1 && group.max === 1) return t("guest.pickOne");
    if (group.min === 0) return t("guest.pickUpTo", { n: num(group.max) });
    if (group.min === group.max) return t("guest.pickExactly", { n: num(group.min) });
    return t("guest.pickBetween", { min: num(group.min), max: num(group.max) });
  };

  return (
    <div className="menu-theme flex min-h-0 flex-1 flex-col" style={{ background: "var(--m-bg)" }}>
      <div className="relative shrink-0">
        <div
          ref={artRef}
          className="mx-auto flex aspect-[5/4] max-h-[38vh] w-full items-center justify-center p-6"
          style={{ background: item.tint ?? "var(--m-surface)" }}
        >
          <div className="h-full max-h-64 w-full max-w-64">
            <ItemArt item={item} name={name} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="menu-surface absolute end-4 top-4 flex size-10 items-center justify-center rounded-full shadow-md transition-transform active:scale-90"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
        <span className="absolute inset-x-0 -bottom-px h-6 rounded-t-[1.5rem]" style={{ background: "var(--m-bg)" }} />
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="menu-display text-[1.75rem] leading-tight">{name}</h2>
          <p className="menu-display shrink-0 pt-1.5 text-lg tabular">{money(item.price)}</p>
        </div>
        <p className="menu-muted mt-2 text-[0.95rem] leading-relaxed">{pick(item.descEn, item.descAr)}</p>
        <TagList tags={item.tags} className="mt-3" />

        {item.groupIds.map((groupId) => {
          const group = groups[groupId];
          if (!group) return null;
          const chosen = selections[group.id] ?? [];
          const full = group.max > 1 && chosen.length >= group.max;
          return (
            <fieldset key={group.id} className="mt-7">
              <legend className="flex w-full items-baseline justify-between gap-3">
                <span className="menu-display text-lg">{pick(group.nameEn, group.nameAr)}</span>
                <span className="menu-muted flex items-center gap-2 text-xs">
                  {ruleLabel(group)}
                  {group.min > 0 && <span className="menu-accent rounded-full px-2 py-0.5 text-[0.65rem] font-semibold">{t("guest.required")}</span>}
                </span>
              </legend>
              <div className="menu-line mt-3 divide-y border-y" style={{ borderColor: "inherit" }}>
                {group.options.map((option) => {
                  const checked = chosen.includes(option.id);
                  const disabled = !checked && full;
                  const single = group.max === 1;
                  return (
                    <label
                      key={option.id}
                      className={clsx("menu-line flex min-h-12 items-center gap-3 py-2.5 transition-opacity", disabled && "opacity-40")}
                    >
                      <input
                        type={single ? "radio" : "checkbox"}
                        name={group.id}
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggle(group, option.id)}
                        onClick={() => {
                          // Let guests un-pick an optional single choice by tapping it again.
                          if (single && checked && group.min === 0) toggle(group, option.id);
                        }}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden
                        className={clsx(
                          "flex size-5 shrink-0 items-center justify-center border-2 transition-colors peer-focus-visible:ring-2",
                          single ? "rounded-full" : "rounded-md",
                        )}
                        style={{
                          borderColor: checked ? "var(--m-accent)" : "color-mix(in oklab, var(--m-ink) 35%, transparent)",
                          background: checked ? "var(--m-accent)" : "transparent",
                        }}
                      >
                        {checked && (
                          <svg viewBox="0 0 16 16" className="size-3" style={{ color: "var(--m-accent-ink)" }}>
                            <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className="flex-1 text-[0.95rem]">{pick(option.nameEn, option.nameAr)}</span>
                      {option.price > 0 && <span className="menu-muted text-sm tabular">+{money(option.price)}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        <label className="mt-7 block">
          <span className="menu-display text-lg">{t("guest.kitchenNote")}</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value.slice(0, 140))}
            rows={2}
            placeholder={t("guest.kitchenNotePlaceholder")}
            className="menu-surface menu-radius menu-line mt-2 w-full resize-none border px-3.5 py-3 text-[0.95rem] outline-none placeholder:opacity-50 focus:border-[var(--m-accent)]"
          />
        </label>
      </div>

      <div className="menu-line flex shrink-0 items-center gap-3 border-t px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]" style={{ background: "var(--m-bg)" }}>
        <Stepper value={qty} onChange={setQty} min={1} label={t("guest.quantity")} />
        <button
          type="button"
          disabled={!result.ok}
          onClick={() => onAdd({ qty, selections, note, origin: artRef.current })}
          className="menu-accent menu-radius flex h-13 flex-1 items-center justify-between gap-3 px-5 text-base font-semibold whitespace-nowrap transition-transform active:scale-[0.97] disabled:opacity-50"
        >
          <span>{t("guest.addToOrder")}</span>
          <span className="tabular">{money(unitPrice * qty)}</span>
        </button>
      </div>
    </div>
  );
};
