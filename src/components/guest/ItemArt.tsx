import clsx from "clsx";
import { ProductArt } from "@/components/art/ProductArt";
import type { MenuItem } from "@/lib/menu/types";
import { photoUrl } from "@/lib/photos";

type ItemArtProps = { item: MenuItem; name: string; className?: string };

/**
 * The item's photo, its illustration, or a typographic monogram. A photo fills
 * the nearest positioned box edge to edge, so every container that shows art
 * must be `relative` (they all are).
 */
export const ItemArt = ({ item, name, className }: ItemArtProps) => {
  if (item.photo) {
    return (
      // Already resized to WebP on upload, so a plain img is the lightest option.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoUrl(item.photo)} alt="" loading="lazy" decoding="async" className={clsx("absolute inset-0 size-full object-cover", className)} />
    );
  }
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
