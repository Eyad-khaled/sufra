import type { ArtSpec } from "@/lib/art/types";
import { renderBurger } from "./burger";
import { renderDessert, renderDrink, renderFries, renderSide } from "./sides";

export const renderArt = (spec: ArtSpec) => {
  switch (spec.kind) {
    case "burger":
      return renderBurger(spec);
    case "fries":
      return renderFries(spec);
    case "side":
      return renderSide(spec);
    case "drink":
      return renderDrink(spec);
    case "dessert":
      return renderDessert(spec);
    case "combo":
      return (
        <g>
          <g transform="translate(150 -6) scale(.62)">{renderDrink(spec.drink)}</g>
          <g transform="translate(-8 70) scale(.58)">{renderFries(spec.fries)}</g>
          <g transform="translate(56 92) scale(.72)">{renderBurger(spec.burger)}</g>
        </g>
      );
  }
};

type ProductArtProps = {
  art: ArtSpec;
  /** Pass a label when the art carries meaning; omit it for decorative use */
  label?: string;
  className?: string;
};

/**
 * Illustrations are drawn from data as inline SVG: crisp at any size, no image
 * requests, and they recolour with the product's palette.
 */
export const ProductArt = ({ art, label, className }: ProductArtProps) => (
  <svg
    viewBox="0 0 400 400"
    className={className}
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable="false"
  >
    {renderArt(art)}
  </svg>
);
