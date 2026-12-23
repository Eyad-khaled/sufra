"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setActiveRestaurant, staffForApi } from "@/lib/auth/session";
import { newToken } from "@/lib/ids";
import { ITEM_TAGS, type ItemTag } from "@/lib/menu/types";
import { toMinor } from "@/lib/money";
import { supabaseServer } from "@/lib/supabase/server";
import { parseTheme, type Theme } from "@/lib/theme";
import { ART_LIBRARY } from "@/lib/art/library";
import { isOwnPhotoPath, PHOTO_BUCKET } from "@/lib/photos";

type Result = { ok: true; id?: string } | { ok: false; error: string };

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const integer = (value: unknown, min: number, max: number, fallback: number) => {
  const number = Math.round(Number(value));
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

/**
 * Owners and managers only, scoped to the restaurant they're working in. Row
 * Level Security enforces the same scope in the database, so every query below
 * also filters by `restaurant_id` and treats "no row" as "not yours".
 */
const manager = async () => {
  const staff = await staffForApi(["owner", "manager"]);
  if (!staff) throw new Error("Not allowed");
  return { restaurantId: staff.membership.restaurantId, db: await supabaseServer() };
};

type Db = Awaited<ReturnType<typeof manager>>["db"];

const fail = (error: { message: string } | null, code = "generic"): Result => {
  if (error) console.error(error.message);
  return { ok: false, error: code };
};

const owns = async (db: Db, table: "categories" | "items" | "option_groups" | "dining_tables", id: string, restaurantId: string) => {
  const { data } = await db.from(table).select("id").eq("id", id).eq("restaurant_id", restaurantId).maybeSingle();
  return !!data;
};

const nextSort = async (db: Db, table: "categories" | "dining_tables", restaurantId: string) => {
  const { data } = await db.from(table).select("sort").eq("restaurant_id", restaurantId).order("sort", { ascending: false }).limit(1);
  return (data?.[0]?.sort ?? -1) + 1;
};

const removePhoto = async (db: Db, path: string) => {
  const { error } = await db.storage.from(PHOTO_BUCKET).remove([path]);
  if (error) console.error(error.message);
};

/* ------------------------------- Categories ------------------------------ */

export const saveCategory = async (input: { id?: string; nameEn: string; nameAr: string }): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const nameEn = text(input.nameEn, 40);
  const nameAr = text(input.nameAr, 40);
  if (!nameEn && !nameAr) return { ok: false, error: "name" };
  const names = { name_en: nameEn || nameAr, name_ar: nameAr || nameEn };
  if (input.id) {
    const { data, error } = await db.from("categories").update(names).eq("id", input.id).eq("restaurant_id", restaurantId).select("id");
    if (error || !data?.length) return fail(error, "not-found");
    revalidatePath("/app/menu");
    return { ok: true, id: input.id };
  }
  const { data, error } = await db
    .from("categories")
    .insert({ restaurant_id: restaurantId, ...names, sort: await nextSort(db, "categories", restaurantId) })
    .select("id")
    .single();
  if (error) return fail(error);
  revalidatePath("/app/menu");
  return { ok: true, id: data.id };
};

export const deleteCategory = async (id: string): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const { data, error } = await db.from("categories").delete().eq("id", id).eq("restaurant_id", restaurantId).select("id");
  if (error || !data?.length) return fail(error, "not-found");
  revalidatePath("/app/menu");
  return { ok: true };
};

/** Swaps sort positions with the neighbour above or below, then renumbers the list. */
const move = async (db: Db, table: "categories" | "items", id: string, restaurantId: string, direction: -1 | 1, categoryId?: string) => {
  const { data: rows } =
    table === "items" && categoryId
      ? await db.from("items").select("id").eq("restaurant_id", restaurantId).eq("category_id", categoryId).order("sort").order("seq")
      : await db.from(table).select("id").eq("restaurant_id", restaurantId).order("sort").order("seq");
  if (!rows) return;
  const index = rows.findIndex((row) => row.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= rows.length) return;
  [rows[index], rows[target]] = [rows[target]!, rows[index]!];
  await Promise.all(rows.map((row, sort) => db.from(table).update({ sort }).eq("id", row.id)));
};

export const moveCategory = async (id: string, direction: -1 | 1): Promise<Result> => {
  const { db, restaurantId } = await manager();
  if (!(await owns(db, "categories", id, restaurantId))) return { ok: false, error: "not-found" };
  await move(db, "categories", id, restaurantId, direction === -1 ? -1 : 1);
  revalidatePath("/app/menu");
  return { ok: true };
};

/* --------------------------------- Items -------------------------------- */

export type ItemInput = {
  id?: string;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  price: number | string;
  tags: string[];
  artKey: string | null;
  tint: string | null;
  photo: string | null;
  groupIds: string[];
  available: boolean;
};

export const saveItem = async (input: ItemInput): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const nameEn = text(input.nameEn, 60);
  const nameAr = text(input.nameAr, 60);
  const price = toMinor(input.price);
  if (!nameEn && !nameAr) return { ok: false, error: "name" };
  if (!Number.isFinite(price) || price < 0 || price > 10_000_000) return { ok: false, error: "price" };
  if (!(await owns(db, "categories", input.categoryId, restaurantId))) return { ok: false, error: "category" };

  const wantedGroups = [...new Set(input.groupIds.map(String))];
  const { data: ownedGroups } = wantedGroups.length
    ? await db.from("option_groups").select("id").eq("restaurant_id", restaurantId).in("id", wantedGroups)
    : { data: [] as { id: string }[] };
  const owned = new Set((ownedGroups ?? []).map((group) => group.id));
  const groupIds = wantedGroups.filter((groupId) => owned.has(groupId));

  const tags = input.tags.filter((tag): tag is ItemTag => (ITEM_TAGS as readonly string[]).includes(tag));
  const art = input.artKey ? ART_LIBRARY.find((entry) => entry.key === input.artKey)?.art ?? null : null;
  const tint = input.tint && /^#[0-9a-f]{6}$/i.test(input.tint) ? input.tint : null;
  const photo = typeof input.photo === "string" && isOwnPhotoPath(input.photo, restaurantId) ? input.photo : null;
  const fields = {
    category_id: input.categoryId,
    name_en: nameEn || nameAr,
    name_ar: nameAr || nameEn,
    desc_en: text(input.descEn, 240),
    desc_ar: text(input.descAr, 240),
    price,
    art,
    photo,
    tint,
    tags,
    available: Boolean(input.available),
  };

  let id = input.id;
  if (id) {
    const { data: before } = await db.from("items").select("photo").eq("id", id).eq("restaurant_id", restaurantId).maybeSingle();
    const { data, error } = await db.from("items").update(fields).eq("id", id).eq("restaurant_id", restaurantId).select("id");
    if (error || !data?.length) return fail(error, "not-found");
    // The replaced photo is no longer shown anywhere.
    if (before?.photo && before.photo !== photo) await removePhoto(db, before.photo);
  } else {
    const { data: last } = await db
      .from("items")
      .select("sort")
      .eq("category_id", input.categoryId)
      .order("sort", { ascending: false })
      .limit(1);
    const { data, error } = await db
      .from("items")
      .insert({ ...fields, restaurant_id: restaurantId, sort: (last?.[0]?.sort ?? -1) + 1 })
      .select("id")
      .single();
    if (error) return fail(error);
    id = data.id;
  }

  const { error: unlinkError } = await db.from("item_option_groups").delete().eq("item_id", id);
  if (unlinkError) return fail(unlinkError);
  if (groupIds.length) {
    const { error } = await db.from("item_option_groups").insert(groupIds.map((groupId, sort) => ({ item_id: id, group_id: groupId, sort })));
    if (error) return fail(error);
  }
  revalidatePath("/app/menu");
  return { ok: true, id };
};

export const deleteItem = async (id: string): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const { data, error } = await db.from("items").delete().eq("id", id).eq("restaurant_id", restaurantId).select("id, photo");
  if (error || !data?.length) return fail(error, "not-found");
  if (data[0]?.photo) await removePhoto(db, data[0].photo);
  revalidatePath("/app/menu");
  return { ok: true };
};

export const moveItem = async (id: string, direction: -1 | 1): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const { data: item } = await db.from("items").select("category_id").eq("id", id).eq("restaurant_id", restaurantId).maybeSingle();
  if (!item) return { ok: false, error: "not-found" };
  await move(db, "items", id, restaurantId, direction === -1 ? -1 : 1, item.category_id);
  revalidatePath("/app/menu");
  return { ok: true };
};

/* ----------------------------- Option groups ---------------------------- */

export type GroupInput = {
  id?: string;
  nameEn: string;
  nameAr: string;
  min: number;
  max: number;
  options: { id?: string; nameEn: string; nameAr: string; price: number | string }[];
};

export const saveGroup = async (input: GroupInput): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const nameEn = text(input.nameEn, 40);
  const nameAr = text(input.nameAr, 40);
  const options = input.options
    .map((option) => ({ id: option.id, nameEn: text(option.nameEn, 60), nameAr: text(option.nameAr, 60), price: toMinor(option.price) }))
    .filter((option) => option.nameEn || option.nameAr)
    .slice(0, 30);
  if (!nameEn && !nameAr) return { ok: false, error: "name" };
  if (options.length === 0) return { ok: false, error: "options" };
  if (options.some((option) => !Number.isFinite(option.price) || option.price < 0)) return { ok: false, error: "price" };
  const max = integer(input.max, 1, options.length, 1);
  const min = integer(input.min, 0, max, 0);
  const fields = { name_en: nameEn || nameAr, name_ar: nameAr || nameEn, min_choices: min, max_choices: max };

  let id = input.id;
  if (id) {
    const { data, error } = await db.from("option_groups").update(fields).eq("id", id).eq("restaurant_id", restaurantId).select("id");
    if (error || !data?.length) return fail(error, "not-found");
  } else {
    const { data, error } = await db.from("option_groups").insert({ ...fields, restaurant_id: restaurantId }).select("id").single();
    if (error) return fail(error);
    id = data.id;
  }

  const { data: existing } = await db.from("options").select("id").eq("group_id", id);
  const existingIds = new Set((existing ?? []).map((row) => row.id));
  const keep = new Set(options.flatMap((option) => (option.id && existingIds.has(option.id) ? [option.id] : [])));
  const removed = [...existingIds].filter((optionId) => !keep.has(optionId));
  if (removed.length) {
    const { error } = await db.from("options").delete().in("id", removed);
    if (error) return fail(error);
  }
  const writes = options.map((option, sort) => {
    const row = { name_en: option.nameEn || option.nameAr, name_ar: option.nameAr || option.nameEn, price: option.price, sort };
    return option.id && keep.has(option.id)
      ? db.from("options").update(row).eq("id", option.id)
      : db.from("options").insert({ ...row, group_id: id });
  });
  const failed = (await Promise.all(writes)).find((result) => result.error);
  if (failed) return fail(failed.error);
  revalidatePath("/app/menu");
  return { ok: true, id };
};

export const deleteGroup = async (id: string): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const { data, error } = await db.from("option_groups").delete().eq("id", id).eq("restaurant_id", restaurantId).select("id");
  if (error || !data?.length) return fail(error, "not-found");
  revalidatePath("/app/menu");
  return { ok: true };
};

/* -------------------------------- Tables -------------------------------- */

export const addTable = async (input: { label: string; zone: string; seats: number }): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const label = text(input.label, 12);
  if (!label) return { ok: false, error: "label" };
  const { data: clash } = await db.from("dining_tables").select("id").eq("restaurant_id", restaurantId).eq("label", label).maybeSingle();
  if (clash) return { ok: false, error: "duplicate" };
  const { error } = await db.from("dining_tables").insert({
    restaurant_id: restaurantId,
    label,
    seats: integer(input.seats, 1, 30, 4),
    zone: text(input.zone, 24) || "Main",
    token: newToken(),
    sort: await nextSort(db, "dining_tables", restaurantId),
  });
  if (error) return fail(error);
  revalidatePath("/app/tables");
  return { ok: true };
};

export const deleteTable = async (id: string): Promise<Result> => {
  const { db, restaurantId } = await manager();
  if (!(await owns(db, "dining_tables", id, restaurantId))) return { ok: false, error: "not-found" };
  const { data: open } = await db
    .from("orders")
    .select("id")
    .eq("table_id", id)
    .neq("status", "cancelled")
    .or("status.in.(received,preparing,ready),paid.is.false")
    .limit(1);
  if (open?.length) return { ok: false, error: "busy" };
  const { error } = await db.from("dining_tables").delete().eq("id", id).eq("restaurant_id", restaurantId);
  if (error) return fail(error);
  revalidatePath("/app/tables");
  return { ok: true };
};

/** Issues a new QR token; the old printed code stops working immediately. */
export const rotateTableToken = async (id: string): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const { data, error } = await db.from("dining_tables").update({ token: newToken() }).eq("id", id).eq("restaurant_id", restaurantId).select("id");
  if (error || !data?.length) return fail(error, "not-found");
  revalidatePath("/app/tables");
  return { ok: true };
};

/* ------------------------------ Brand & settings ------------------------- */

export const saveTheme = async (theme: Theme): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const { error } = await db.from("restaurants").update({ theme: parseTheme(theme) }).eq("id", restaurantId);
  if (error) return fail(error);
  revalidatePath("/app", "layout");
  return { ok: true };
};

export type SettingsInput = {
  nameEn: string;
  nameAr: string;
  taglineEn: string;
  taglineAr: string;
  guestIdentity: "optional" | "required";
  defaultLocale: "en" | "ar";
  arabicDigits: boolean;
  servicePct: number;
  vatPct: number;
};

export const saveSettings = async (input: SettingsInput): Promise<Result> => {
  const { db, restaurantId } = await manager();
  const nameEn = text(input.nameEn, 60);
  const nameAr = text(input.nameAr, 60);
  if (!nameEn && !nameAr) return { ok: false, error: "name" };
  const { error } = await db
    .from("restaurants")
    .update({
      name_en: nameEn || nameAr,
      name_ar: nameAr || nameEn,
      tagline_en: text(input.taglineEn, 120),
      tagline_ar: text(input.taglineAr, 120),
      guest_identity: input.guestIdentity === "required" ? "required" : "optional",
      default_locale: input.defaultLocale === "ar" ? "ar" : "en",
      arabic_digits: Boolean(input.arabicDigits),
      service_pct: integer(input.servicePct, 0, 30, 12),
      vat_pct: integer(input.vatPct, 0, 30, 14),
    })
    .eq("id", restaurantId);
  if (error) return fail(error);
  revalidatePath("/app", "layout");
  return { ok: true };
};

/* --------------------------------- Misc --------------------------------- */

export const switchRestaurant = async (form: FormData) => {
  const staff = await staffForApi(["owner", "manager", "kitchen", "waiter"]);
  const target = String(form.get("restaurantId") ?? "");
  if (staff?.memberships.some((membership) => membership.restaurantId === target)) await setActiveRestaurant(target);
  redirect("/app");
};

/** Demo restaurants only: puts the menu, tables and history back as shipped. */
export const resetDemo = async () => {
  const { db, restaurantId } = await manager();
  const { data, error } = await db.rpc("reset_demo", { p_restaurant: restaurantId });
  if (error) console.error(error.message);
  if (!data) return;
  // The demo restaurants were rebuilt with new ids; pick OOZE again.
  const { data: ooze } = await db.from("restaurants").select("id").eq("slug", "ooze").maybeSingle();
  if (ooze) await setActiveRestaurant(ooze.id);
  redirect("/demo");
};
