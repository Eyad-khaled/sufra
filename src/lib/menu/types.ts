import type { ArtSpec } from "@/lib/art/types";
import type { Theme } from "@/lib/theme";
import type { Locale } from "@/lib/money";

export const ITEM_TAGS = ["bestseller", "new", "spicy", "vegetarian", "vegan"] as const;
export type ItemTag = (typeof ITEM_TAGS)[number];

export type MenuOption = { id: string; nameEn: string; nameAr: string; price: number };

export type MenuOptionGroup = {
  id: string;
  nameEn: string;
  nameAr: string;
  /** 0 = optional; 1 with max 1 = pick exactly one */
  min: number;
  max: number;
  options: MenuOption[];
};

export type MenuItem = {
  id: string;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  price: number;
  art: ArtSpec | null;
  /** Storage path of a real photo; shown instead of the illustration. */
  photo: string | null;
  tint: string | null;
  tags: ItemTag[];
  available: boolean;
  groupIds: string[];
};

export type MenuCategory = { id: string; nameEn: string; nameAr: string };

export type Menu = {
  categories: MenuCategory[];
  items: MenuItem[];
  groups: Record<string, MenuOptionGroup>;
};

export type GuestIdentityMode = "optional" | "required";

export type RestaurantPublic = {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  taglineEn: string;
  taglineAr: string;
  theme: Theme;
  guestIdentity: GuestIdentityMode;
  defaultLocale: Locale;
  arabicDigits: boolean;
  servicePct: number;
  vatPct: number;
  isDemo: boolean;
  /** Approved by the Sufra team (or a demo): guests can order. */
  live: boolean;
};

/** Chosen option ids keyed by option group id. */
export type Selections = Record<string, string[]>;

export type CartLine = {
  key: string;
  itemId: string;
  qty: number;
  selections: Selections;
  note: string;
};

export type OptionSnapshot = { groupEn: string; groupAr: string; nameEn: string; nameAr: string; price: number };

export const ORDER_STATUSES = ["received", "preparing", "ready", "served", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderLine = {
  id: string;
  nameEn: string;
  nameAr: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  options: OptionSnapshot[];
  note: string;
};

export type Order = {
  id: string;
  number: number;
  status: OrderStatus;
  tableId: string;
  tableLabel: string;
  guestName: string | null;
  guestPhone: string | null;
  note: string;
  subtotal: number;
  service: number;
  vat: number;
  total: number;
  paid: boolean;
  createdAt: number;
  updatedAt: number;
  lines: OrderLine[];
};

export type ServiceRequest = {
  id: string;
  tableId: string;
  tableLabel: string;
  kind: "waiter" | "bill";
  createdAt: number;
};
