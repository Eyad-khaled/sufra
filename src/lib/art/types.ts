/* ---------- Illustration specs ---------- */

export type BunStyle = "sesame" | "brioche" | "charcoal" | "potato";
export type PattyStyle = "beef" | "chicken" | "falafel" | "mushroom";
export type BurgerExtra =
  | "bacon"
  | "onion"
  | "pickles"
  | "jalapeno"
  | "egg"
  | "mushrooms"
  | "rings"
  | "tomato"
  | "lettuce"
  | "slaw";

export type BurgerArtSpec = {
  kind: "burger";
  bun: BunStyle;
  patties: PattyStyle[];
  /** Cheese colour, or null for no cheese */
  cheese: string | null;
  sauce: string;
  /** Layers between top bun and the first patty, listed top to bottom */
  toppings: BurgerExtra[];
};

export type FriesArtSpec = {
  kind: "fries";
  style: "crinkle" | "cheese" | "loaded" | "sweet" | "dukkah";
  carton: string;
};

export type SideArtSpec = {
  kind: "side";
  style: "rings" | "pickles" | "sticks" | "slaw" | "bites" | "tenders" | "wings";
};

export type DrinkArtSpec = {
  kind: "drink";
  style: "cup" | "shake" | "bottle" | "glass";
  liquid: string;
  accent: string;
};

export type DessertArtSpec = {
  kind: "dessert";
  style: "sundae" | "cookie" | "brownie" | "pie" | "cone";
  accent: string;
};

export type ComboArtSpec = {
  kind: "combo";
  burger: BurgerArtSpec;
  fries: FriesArtSpec;
  drink: DrinkArtSpec;
};

export type ArtSpec =
  | BurgerArtSpec
  | FriesArtSpec
  | SideArtSpec
  | DrinkArtSpec
  | DessertArtSpec
  | ComboArtSpec;

