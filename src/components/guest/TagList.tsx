"use client";

import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";
import type { ItemTag } from "@/lib/menu/types";

const ICON: Record<ItemTag, string> = {
  bestseller: "M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.3L8 11.1 4.1 13.3 5 9 1.7 6l4.4-.5z",
  new: "M8 1v3M8 12v3M1 8h3M12 8h3M3 3l2 2M11 11l2 2M13 3l-2 2M5 11l-2 2",
  spicy: "M8 15c3.3 0 5-2.4 5-5.2C13 6 9.5 4.6 9.5 1c-2 1.2-3 3-3 4.8C5.3 5.2 4.6 4 4.6 4 3.6 5.4 3 7 3 9.8 3 12.6 4.7 15 8 15z",
  vegetarian: "M3 13C3 7 7 3 14 2c0 7-4 11-10 11M3 13l6-6",
  vegan: "M3 13C3 7 7 3 14 2c0 7-4 11-10 11M3 13l6-6",
};

export const TagList = ({ tags, className, compact }: { tags: ItemTag[]; className?: string; compact?: boolean }) => {
  const { t } = useI18n();
  if (tags.length === 0) return null;
  return (
    <ul className={clsx("flex flex-wrap gap-1.5", className)}>
      {tags.map((tag) => (
        <li
          key={tag}
          className={clsx(
            "inline-flex items-center gap-1 rounded-full font-medium",
            compact ? "text-[0.68rem]" : "px-2.5 py-1 text-xs",
            !compact && (tag === "bestseller" ? "menu-accent" : "menu-surface"),
          )}
          style={compact ? { color: tag === "spicy" ? "#e3261b" : "var(--m-muted)" } : undefined}
        >
          <svg viewBox="0 0 16 16" className="size-3" aria-hidden>
            <path
              d={ICON[tag]}
              fill={tag === "bestseller" || tag === "spicy" ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={tag === "bestseller" || tag === "spicy" ? 0 : 1.6}
              strokeLinecap="round"
            />
          </svg>
          {t(`tag.${tag}`)}
        </li>
      ))}
    </ul>
  );
};
