import type { ArtSpec } from "@/lib/art/types";
import { HABBA, OOZE } from "@/lib/db/seed-data";

export type ArtEntry = { key: string; labelEn: string; labelAr: string; art: ArtSpec };

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Illustrations a restaurant can pick for an item. They are the drawings the
 * demo menus use, keyed by name, so the picker can show exactly what a guest
 * will see.
 */
export const ART_LIBRARY: ArtEntry[] = [...OOZE.items, ...HABBA.items]
  .filter((item) => item.art)
  .map((item) => ({ key: slug(item.en), labelEn: item.en, labelAr: item.ar, art: item.art! }));

export const artKeyFor = (art: ArtSpec | null): string | null => {
  if (!art) return null;
  const json = JSON.stringify(art);
  return ART_LIBRARY.find((entry) => JSON.stringify(entry.art) === json)?.key ?? null;
};
