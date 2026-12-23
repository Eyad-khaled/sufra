"use client";

import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";
import type { MenuItem } from "@/lib/menu/types";
import type { MenuLayout } from "@/lib/theme";
import { ItemArt } from "./ItemArt";
import { TagList } from "./TagList";

type TileProps = { item: MenuItem; layout: MenuLayout; index: number; inCart: number; onOpen: (item: MenuItem) => void };

const InCartBadge = ({ count }: { count: number }) => {
  const { num } = useI18n();
  if (count === 0) return null;
  return (
    <span className="menu-accent absolute end-2 top-2 flex size-7 items-center justify-center rounded-full text-xs font-bold shadow-sm">
      {num(count)}
    </span>
  );
};

/** One menu item, drawn three ways depending on the restaurant's chosen layout. */
export const MenuItemTile = ({ item, layout, index, inCart, onOpen }: TileProps) => {
  const { pick, money, t } = useI18n();
  const name = pick(item.nameEn, item.nameAr);
  const description = pick(item.descEn, item.descAr);
  const soldOut = !item.available;
  const common = {
    type: "button" as const,
    onClick: () => onOpen(item),
    disabled: soldOut,
    "aria-label": soldOut ? `${name}, ${t("guest.soldOut")}` : `${name}, ${money(item.price)}`,
  };

  if (layout === "list") {
    return (
      <button {...common} className="menu-line group flex w-full items-center gap-4 border-b py-4 text-start transition-opacity disabled:opacity-45">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <h3 className="menu-display truncate text-[1.12rem]">{name}</h3>
            <span aria-hidden className="mx-1 min-w-6 flex-1 translate-y-[-0.3em] border-b border-dotted opacity-40" style={{ borderColor: "var(--m-ink)" }} />
            <span className="menu-display shrink-0 text-[1.02rem] tabular">{soldOut ? t("guest.soldOut") : money(item.price)}</span>
          </div>
          <p className="menu-muted mt-1 line-clamp-2 text-sm leading-snug">{description}</p>
          <TagList tags={item.tags} compact className="mt-1.5 gap-x-3" />
        </div>
        <div className="relative size-18 shrink-0 overflow-hidden rounded-full p-1.5 transition-transform group-active:scale-95" style={{ background: item.tint ?? "var(--m-surface)" }}>
          <ItemArt item={item} name={name} className={clsx(soldOut && "grayscale")} />
          {inCart > 0 && <InCartBadge count={inCart} />}
        </div>
      </button>
    );
  }

  if (layout === "poster") {
    const flip = index % 2 === 1;
    return (
      <button
        {...common}
        className="menu-radius-lg group relative flex min-h-56 w-full overflow-hidden text-start transition-transform active:scale-[0.985] disabled:opacity-50"
        style={{ background: item.tint ?? "var(--m-surface)" }}
      >
        {/* A photo fills the whole poster; an illustration sits to one side. */}
        <div className={clsx("absolute inset-y-0 flex items-center", item.photo ? "inset-x-0" : ["w-[62%]", flip ? "start-[-6%]" : "end-[-6%]"])}>
          <ItemArt item={item} name={name} className={clsx("drop-shadow-xl transition-transform duration-500 group-hover:scale-105", soldOut && "grayscale")} />
        </div>
        <div className={clsx("relative z-10 flex w-[52%] flex-col justify-between p-5", flip && "ms-auto items-end text-end")}>
          <div>
            <h3 className="menu-display text-[1.7rem] leading-[0.95] text-white [text-shadow:0_2px_18px_rgb(0_0_0/0.35)]">{name}</h3>
            <p className="mt-2 line-clamp-3 text-[0.8rem] leading-snug text-white/85">{description}</p>
          </div>
          <span className="menu-accent menu-radius mt-4 inline-flex w-fit px-3 py-1.5 text-sm font-bold tabular">
            {soldOut ? t("guest.soldOut") : money(item.price)}
          </span>
        </div>
        <span aria-hidden className={clsx("absolute inset-0 bg-gradient-to-r to-transparent rtl:bg-gradient-to-l", item.photo ? "from-black/65 via-black/25" : "from-black/35")} style={flip ? { transform: "scaleX(-1)" } : undefined} />
        <InCartBadge count={inCart} />
      </button>
    );
  }

  return (
    <button {...common} className="menu-surface menu-radius-lg group relative flex flex-col overflow-hidden text-start shadow-[0_1px_0_rgb(0_0_0/0.06)] transition-transform active:scale-[0.97] disabled:opacity-55">
      <div className="relative aspect-square p-3" style={{ background: item.tint ?? "color-mix(in oklab, var(--m-bg) 60%, var(--m-surface))" }}>
        <ItemArt item={item} name={name} className={clsx("transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105", soldOut && "grayscale")} />
        <InCartBadge count={inCart} />
        {item.tags.includes("bestseller") && (
          <span className="menu-accent absolute start-2 top-2 rounded-full px-2 py-0.5 text-[0.62rem] font-bold tracking-wide uppercase rtl:tracking-normal">
            {t("tag.bestseller")}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="menu-display text-[1.02rem] leading-tight">{name}</h3>
        <p className="menu-muted mt-1 line-clamp-2 text-xs leading-snug">{description}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-bold tabular">{soldOut ? t("guest.soldOut") : money(item.price)}</span>
          {!soldOut && (
            <span aria-hidden className="menu-accent flex size-8 items-center justify-center rounded-full transition-transform group-active:rotate-90">
              <svg viewBox="0 0 16 16" className="size-3.5">
                <path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </button>
  );
};
