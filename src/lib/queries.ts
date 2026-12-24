import "server-only";
import type { ArtSpec } from "@/lib/art/types";
import { ITEM_TAGS } from "@/lib/menu/types";
import type {
  ItemTag,
  Menu,
  MenuItem,
  MenuOptionGroup,
  OptionSnapshot,
  Order,
  OrderStatus,
  RestaurantPublic,
  ServiceRequest,
} from "@/lib/menu/types";
import type { Database, Json } from "@/lib/supabase/database.types";
import { supabasePublic, supabaseServer } from "@/lib/supabase/server";
import { parseTheme } from "@/lib/theme";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

/** Throws on a database error: a page that can't load its data should fail loudly, not render empty. */
const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }): T => {
  if (error) throw new Error(error.message);
  return data as T;
};

/* ------------------------------ Restaurants ----------------------------- */

const toRestaurant = (row: Row<"restaurants">): RestaurantPublic => ({
  id: row.id,
  slug: row.slug,
  nameEn: row.name_en,
  nameAr: row.name_ar,
  taglineEn: row.tagline_en,
  taglineAr: row.tagline_ar,
  theme: parseTheme(row.theme),
  guestIdentity: row.guest_identity === "required" ? "required" : "optional",
  defaultLocale: row.default_locale === "ar" ? "ar" : "en",
  arabicDigits: row.arabic_digits,
  servicePct: row.service_pct,
  vatPct: row.vat_pct,
  isDemo: row.is_demo,
  live: row.is_demo || row.approved_at !== null,
});

// Restaurant profiles are public (they're what a guest sees), so no session is needed.
export const getRestaurant = async (id: string): Promise<RestaurantPublic | null> => {
  const row = unwrap(await supabasePublic().from("restaurants").select("*").eq("id", id).maybeSingle());
  return row ? toRestaurant(row) : null;
};

export const getRestaurantBySlug = async (slug: string): Promise<RestaurantPublic | null> => {
  const row = unwrap(await supabasePublic().from("restaurants").select("*").eq("slug", slug).maybeSingle());
  return row ? toRestaurant(row) : null;
};

/* -------------------------------- Tables -------------------------------- */

export type DiningTable = { id: string; label: string; seats: number; zone: string; token: string };

/** Staff only: table tokens are the guests' keys. */
export const getTables = async (restaurantId: string): Promise<DiningTable[]> => {
  const supabase = await supabaseServer();
  return unwrap(
    await supabase
      .from("dining_tables")
      .select("id, label, seats, zone, token")
      .eq("restaurant_id", restaurantId)
      .order("sort")
      .order("label"),
  );
};

/** Demo restaurants' tables, which the public /demo page links to. */
export const getDemoTables = async (slug: string): Promise<DiningTable[]> => {
  const rows = unwrap(await supabasePublic().rpc("demo_tables"));
  return rows.filter((row) => row.slug === slug).map(({ id, label, seats, zone, token }) => ({ id, label, seats, zone, token }));
};

export type GuestTable = DiningTable & { restaurantId: string };

export const getTableByToken = async (token: string): Promise<GuestTable | null> => {
  if (!token || token.length > 64) return null;
  const row = unwrap(await supabasePublic().rpc("guest_table", { p_token: token }));
  return (row as GuestTable | null) ?? null;
};

/* --------------------------------- Menu --------------------------------- */

const isTag = (value: unknown): value is ItemTag => (ITEM_TAGS as readonly unknown[]).includes(value);

/** Menus are public. Order follows the owner's sort, then creation order. */
export const getMenu = async (restaurantId: string): Promise<Menu> => {
  const db = supabasePublic();
  const [categories, items, links, groups] = await Promise.all([
    db.from("categories").select("id, name_en, name_ar").eq("restaurant_id", restaurantId).order("sort").order("seq"),
    db.from("items").select("*").eq("restaurant_id", restaurantId).order("sort").order("seq"),
    db
      .from("item_option_groups")
      .select("item_id, group_id, sort, items!inner(restaurant_id)")
      .eq("items.restaurant_id", restaurantId)
      .order("sort"),
    db
      .from("option_groups")
      .select("id, name_en, name_ar, min_choices, max_choices, options(id, name_en, name_ar, price, sort, seq)")
      .eq("restaurant_id", restaurantId)
      .order("seq"),
  ]);

  const categoryRows = unwrap(categories);
  const categoryOrder = new Map(categoryRows.map((category, index) => [category.id, index]));
  const groupIdsByItem = new Map<string, string[]>();
  for (const link of unwrap(links)) groupIdsByItem.set(link.item_id, [...(groupIdsByItem.get(link.item_id) ?? []), link.group_id]);

  const menuItems: MenuItem[] = unwrap(items)
    // Items follow their category's position, then their own.
    .sort((a, b) => (categoryOrder.get(a.category_id) ?? 0) - (categoryOrder.get(b.category_id) ?? 0) || a.sort - b.sort || a.seq - b.seq)
    .map((row) => ({
      id: row.id,
      categoryId: row.category_id,
      nameEn: row.name_en,
      nameAr: row.name_ar,
      descEn: row.desc_en,
      descAr: row.desc_ar,
      price: row.price,
      art: (row.art as ArtSpec | null) ?? null,
      photo: row.photo,
      tint: row.tint,
      tags: Array.isArray(row.tags) ? row.tags.filter(isTag) : [],
      available: row.available,
      groupIds: groupIdsByItem.get(row.id) ?? [],
    }));

  const groupMap: Record<string, MenuOptionGroup> = {};
  for (const group of unwrap(groups)) {
    groupMap[group.id] = {
      id: group.id,
      nameEn: group.name_en,
      nameAr: group.name_ar,
      min: group.min_choices,
      max: group.max_choices,
      options: [...group.options]
        .sort((a, b) => a.sort - b.sort || a.seq - b.seq)
        .map((option) => ({ id: option.id, nameEn: option.name_en, nameAr: option.name_ar, price: option.price })),
    };
  }

  return {
    categories: categoryRows.map((category) => ({ id: category.id, nameEn: category.name_en, nameAr: category.name_ar })),
    items: menuItems,
    groups: groupMap,
  };
};

export const getSoldOut = async (restaurantId: string): Promise<string[]> =>
  unwrap(await supabasePublic().from("items").select("id").eq("restaurant_id", restaurantId).eq("available", false)).map((row) => row.id);

/* -------------------------------- Orders -------------------------------- */

/** Matches orders?select=*,dining_tables(label),order_items(*) and the guest_snapshot function. */
type OrderRow = Row<"orders"> & { dining_tables: { label: string } | null; order_items: Row<"order_items">[] };

const ORDER_SELECT = "*, dining_tables(label), order_items(*)";

export const toOrder = (row: OrderRow): Order => ({
  id: row.id,
  number: row.number,
  status: row.status as OrderStatus,
  tableId: row.table_id,
  tableLabel: row.dining_tables?.label ?? "",
  guestName: row.guest_name,
  guestPhone: row.guest_phone,
  note: row.note,
  subtotal: row.subtotal,
  service: row.service,
  vat: row.vat,
  total: row.total,
  paid: row.paid,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lines: [...row.order_items]
    .sort((a, b) => a.seq - b.seq)
    .map((line) => ({
      id: line.id,
      nameEn: line.name_en,
      nameAr: line.name_ar,
      qty: line.qty,
      unitPrice: line.unit_price,
      lineTotal: line.line_total,
      options: (Array.isArray(line.options) ? line.options : []) as OptionSnapshot[],
      note: line.note,
    })),
});

/** Orders the kitchen and floor still care about: unfinished, or served but unpaid. */
export const getLiveOrders = async (restaurantId: string): Promise<Order[]> => {
  const supabase = await supabaseServer();
  const rows = unwrap(
    await supabase
      .from("orders")
      .select(ORDER_SELECT)
      .eq("restaurant_id", restaurantId)
      .or("status.in.(received,preparing,ready),and(status.eq.served,paid.is.false)")
      .order("created_at"),
  );
  return rows.map(toOrder);
};

export const getOrderHistory = async (
  restaurantId: string,
  options: { status?: OrderStatus | "all"; days: number; limit: number },
): Promise<Order[]> => {
  const supabase = await supabaseServer();
  let query = supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("restaurant_id", restaurantId)
    .gte("created_at", Date.now() - options.days * 86_400_000);
  if (options.status && options.status !== "all") query = query.eq("status", options.status);
  return unwrap(await query.order("created_at", { ascending: false }).limit(options.limit)).map(toOrder);
};

export const getOpenRequests = async (restaurantId: string): Promise<ServiceRequest[]> => {
  const supabase = await supabaseServer();
  const rows = unwrap(
    await supabase
      .from("service_requests")
      .select("id, table_id, kind, created_at, dining_tables(label)")
      .eq("restaurant_id", restaurantId)
      .eq("status", "open")
      .order("created_at"),
  );
  return rows.map((row) => ({
    id: row.id,
    tableId: row.table_id,
    tableLabel: row.dining_tables?.label ?? "",
    kind: row.kind === "bill" ? "bill" : "waiter",
    createdAt: row.created_at,
  }));
};

/* --------------------------------- Guests -------------------------------- */

export type GuestSnapshotData = {
  session: { id: string; name: string | null; phone: string | null } | null;
  orders: Order[];
  requests: ("waiter" | "bill")[];
  soldOut: string[];
  /** The guest ordered during this visit, so they may rate it. */
  canReview: boolean;
  review: { rating: number; comment: string } | null;
};

/** Everything a guest's screen shows besides the menu, checked against the table token. */
export const getGuestSnapshot = async (token: string, sessionId: string | null): Promise<GuestSnapshotData | null> => {
  const raw = unwrap(await supabasePublic().rpc("guest_snapshot", { p_token: token, p_session: sessionId ?? "" })) as {
    session: GuestSnapshotData["session"];
    orders: OrderRow[];
    requests: ("waiter" | "bill")[];
    soldOut: string[];
    canReview?: boolean;
    review?: { rating: number; comment: string } | null;
  } | null;
  if (!raw) return null;
  return {
    session: raw.session,
    orders: raw.orders.map(toOrder),
    requests: raw.requests,
    soldOut: raw.soldOut,
    canReview: raw.canReview ?? false,
    review: raw.review ?? null,
  };
};

/* -------------------------------- Receipts ------------------------------- */

/** A table's open bill (served, unpaid) or one order, for printing. Staff only, through RLS. */
export const getReceiptOrders = async (restaurantId: string, target: { tableId: string } | { orderId: string }): Promise<Order[]> => {
  const supabase = await supabaseServer();
  let query = supabase.from("orders").select(ORDER_SELECT).eq("restaurant_id", restaurantId);
  query = "tableId" in target ? query.eq("table_id", target.tableId).eq("status", "served").eq("paid", false) : query.eq("id", target.orderId);
  return unwrap(await query.order("created_at")).map(toOrder);
};

/* -------------------------------- Reviews -------------------------------- */

export type Review = { id: string; name: string | null; rating: number; comment: string; createdAt: number; tableLabel: string | null };

export const getReviews = async (restaurantId: string): Promise<Review[]> => {
  const supabase = await supabaseServer();
  const rows = unwrap(
    await supabase
      .from("reviews")
      .select("id, name, rating, comment, created_at, dining_tables(label)")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(500),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
    tableLabel: row.dining_tables?.label ?? null,
  }));
};

/* ------------------------------- Analytics ------------------------------ */

export type Analytics = {
  today: { revenue: number; orders: number; avgTicket: number; live: number };
  yesterday: { revenue: number; orders: number };
  daily: { day: number; revenue: number; orders: number }[];
  hourly: number[];
  bestSellers: { nameEn: string; nameAr: string; qty: number; revenue: number }[];
  avgPrepMinutes: number | null;
  identifiedShare: number;
};

const EMPTY_ANALYTICS: Analytics = {
  today: { revenue: 0, orders: 0, avgTicket: 0, live: 0 },
  yesterday: { revenue: 0, orders: 0 },
  daily: [],
  hourly: Array.from({ length: 24 }, () => 0),
  bestSellers: [],
  avgPrepMinutes: null,
  identifiedShare: 0,
};

/** Computed in the database, in the restaurant's own timezone. Owners and managers only. */
export const getAnalytics = async (restaurantId: string): Promise<Analytics> => {
  const supabase = await supabaseServer();
  const raw = unwrap(await supabase.rpc("restaurant_analytics", { p_restaurant: restaurantId })) as Json;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return EMPTY_ANALYTICS;
  const data = raw as unknown as Analytics;
  // avg() over no rows is null; numerics arrive as numbers.
  return { ...data, avgPrepMinutes: data.avgPrepMinutes === null ? null : Number(data.avgPrepMinutes), identifiedShare: Number(data.identifiedShare) };
};
