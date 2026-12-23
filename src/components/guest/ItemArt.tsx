import clsx from "clsx";
import { ProductArt } from "@/components/art/ProductArt";
import type { MenuItem } from "@/lib/menu/types";

type ItemArtProps = { item: MenuItem; name: string; className?: string };

/** The item's illustration, or a typographic monogram when it has none. */
export const ItemArt = ({ item, name, className }: ItemArtProps) => {
  if (item.art) return <ProductArt art={item.art} className={clsx("h-full w-full", className)} />;
  return (
    <span
      aria-hidden
      className={clsx("menu-display flex h-full w-full items-center justify-center text-[2.6em] opacity-80", className)}
    >
      {Array.from(name)[0]}
    </span>
  );
};
