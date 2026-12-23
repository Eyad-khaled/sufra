"use client";

import { useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { ProductArt } from "@/components/art/ProductArt";
import { MenuItemTile } from "@/components/guest/MenuItemTile";
import { Switch } from "@/components/ui/Switch";
import type { ArtEntry } from "@/lib/art/library";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { ITEM_TAGS, type ItemTag, type Menu, type MenuItem } from "@/lib/menu/types";
import { toMinor } from "@/lib/money";
import { deleteItem, saveItem } from "@/lib/owner-actions";
import { newPhotoPath, PHOTO_BUCKET, photoUrl, preparePhoto } from "@/lib/photos";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { themeVars, type Theme } from "@/lib/theme";
import { ruleKey } from "./rules";

export type ItemDraft = {
  id?: string;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  price: string;
  tags: ItemTag[];
  artKey: string | null;
  tint: string | null;
  photo: string | null;
  groupIds: string[];
  available: boolean;
};

const SWATCHES = ["#ffc21a", "#ffe08a", "#e3261b", "#f6d2c4", "#fff8e7", "#dfe8d3", "#33402a", "#d8e6f6", "#1f6fd1", "#4a3428", "#3a2a22", "#9e1b3c"];

const ERRORS: Record<string, MessageKey> = { name: "menuEditor.error.name", price: "menuEditor.error.price", category: "menuEditor.error.generic" };

type ItemSheetProps = { draft: ItemDraft; menu: Menu; library: ArtEntry[]; theme: Theme; restaurantId: string; isDemo: boolean; onDone: () => void };

export const ItemSheet = ({ draft, menu, library, theme, restaurantId, isDemo, onDone }: ItemSheetProps) => {
  const { t, pick, num, dir } = useI18n();
  const [form, setForm] = useState(draft);
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();
  // Photos uploaded while this sheet is open. Whatever isn't saved gets deleted, so storage holds no orphans.
  const uploads = useRef<string[]>([]);
  const discardUploads = (keep: string | null) => {
    const unused = uploads.current.filter((path) => path !== keep);
    uploads.current = [];
    if (unused.length) void supabaseBrowser().storage.from(PHOTO_BUCKET).remove(unused);
  };
  const close = () => {
    discardUploads(null);
    onDone();
  };
  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => setForm((current) => ({ ...current, [key]: value }));
  const art = library.find((entry) => entry.key === form.artKey)?.art ?? null;
  const groups = Object.values(menu.groups);

  const previewItem: MenuItem = {
    id: form.id ?? "preview",
    categoryId: form.categoryId,
    nameEn: form.nameEn || form.nameAr || "—",
    nameAr: form.nameAr || form.nameEn || "—",
    descEn: form.descEn,
    descAr: form.descAr,
    price: Number.isFinite(toMinor(form.price)) ? toMinor(form.price) : 0,
    art,
    photo: form.photo,
    tint: form.tint,
    tags: form.tags,
    available: true,
    groupIds: form.groupIds,
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      // An empty price would read as 0; send something the server rejects instead.
      const result = await saveItem({ ...form, price: form.price.trim() || "missing" });
      if (result.ok) {
        discardUploads(form.photo);
        onDone();
      } else setError(ERRORS[result.error] ?? "menuEditor.error.generic");
    });
  };

  const remove = () => {
    if (!form.id || !window.confirm(t("menuEditor.deleteConfirm", { name: pick(form.nameEn, form.nameAr) }))) return;
    startTransition(async () => {
      const result = await deleteItem(form.id!);
      if (result.ok) close();
      else setError("menuEditor.error.generic");
    });
  };

  return (
    <form
      dir={dir}
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <header className="flex items-center justify-between border-b border-line px-6 py-4">
        <h2 className="font-display text-xl font-bold">{form.id ? t("menuEditor.editItem") : t("menuEditor.newItem")}</h2>
        <button type="button" onClick={close} className="btn-ghost px-3 py-1.5">
          {t("common.close")}
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-x-hidden overflow-y-auto px-6 py-5">
        <div className="menu-theme flex justify-center rounded-2xl p-5" style={themeVars(theme)} dir={dir}>
          <div className={clsx(theme.layout === "cards" ? "w-44" : "w-full max-w-sm")}>
            <MenuItemTile item={previewItem} layout={theme.layout} index={0} inCart={0} onOpen={() => {}} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("menuEditor.nameEn")}>
            <input className="field" dir="ltr" value={form.nameEn} onChange={(event) => set("nameEn", event.target.value)} maxLength={60} />
          </Field>
          <Field label={t("menuEditor.nameAr")}>
            <input className="field" dir="rtl" lang="ar" value={form.nameAr} onChange={(event) => set("nameAr", event.target.value)} maxLength={60} />
          </Field>
          <Field label={t("menuEditor.descEn")}>
            <textarea className="field min-h-20" dir="ltr" value={form.descEn} onChange={(event) => set("descEn", event.target.value)} maxLength={240} />
          </Field>
          <Field label={t("menuEditor.descAr")}>
            <textarea className="field min-h-20" dir="rtl" lang="ar" value={form.descAr} onChange={(event) => set("descAr", event.target.value)} maxLength={240} />
          </Field>
          <Field label={t("menuEditor.price")}>
            <input className="field tabular" dir="ltr" inputMode="decimal" value={form.price} onChange={(event) => set("price", event.target.value)} />
          </Field>
          <Field label={t("menuEditor.category")}>
            <select className="field" value={form.categoryId} onChange={(event) => set("categoryId", event.target.value)}>
              {menu.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {pick(category.nameEn, category.nameAr)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <fieldset>
          <legend className="label">{t("menuEditor.tags")}</legend>
          <div className="flex flex-wrap gap-2">
            {ITEM_TAGS.map((tag) => {
              const on = form.tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("tags", on ? form.tags.filter((value) => value !== tag) : [...form.tags, tag])}
                  className={clsx("rounded-full px-3 py-1.5 text-sm font-medium transition-colors", on ? "bg-ink text-cream" : "bg-sand text-ink-soft hover:bg-line")}
                >
                  {t(`tag.${tag}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        {isDemo ? (
          <fieldset>
            <legend className="label">{t("menuEditor.photo")}</legend>
            <p className="text-xs text-stone">{t("menuEditor.photoDemo")}</p>
          </fieldset>
        ) : (
          <PhotoField
            photo={form.photo}
            restaurantId={restaurantId}
            onUploaded={(path) => {
              uploads.current.push(path);
              set("photo", path);
            }}
            onRemove={() => set("photo", null)}
          />
        )}

        <fieldset>
          <legend className="label">{t("menuEditor.illustration")}</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2">
            <ArtChoice selected={form.artKey === null} label={t("menuEditor.noIllustration")} tint={form.tint} onSelect={() => set("artKey", null)}>
              <span className="font-display text-2xl font-extrabold opacity-70">{Array.from(pick(form.nameEn, form.nameAr) || "A")[0]}</span>
            </ArtChoice>
            {library.map((entry) => (
              <ArtChoice key={entry.key} selected={form.artKey === entry.key} label={pick(entry.labelEn, entry.labelAr)} tint={form.tint} onSelect={() => set("artKey", entry.key)}>
                <ProductArt art={entry.art} className="h-full w-full" />
              </ArtChoice>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">{t("menuEditor.tint")}</legend>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={form.tint === null}
              onClick={() => set("tint", null)}
              className={clsx("rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-line", form.tint === null && "ring-2 ring-ink")}
            >
              {t("menuEditor.pageColour")}
            </button>
            {SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                aria-label={swatch}
                aria-pressed={form.tint === swatch}
                onClick={() => set("tint", swatch)}
                className={clsx("size-8 rounded-full ring-1 ring-black/10 transition-transform hover:scale-110", form.tint === swatch && "ring-2 ring-ink ring-offset-2 ring-offset-cream")}
                style={{ background: swatch }}
              />
            ))}
            <label className="relative size-8 cursor-pointer overflow-hidden rounded-full bg-[conic-gradient(#e3261b,#ffc21a,#3f6b3a,#1f6fd1,#9e1b3c,#e3261b)] ring-1 ring-black/10">
              <span className="sr-only">{t("menuEditor.tint")}</span>
              <input type="color" className="absolute inset-0 cursor-pointer opacity-0" value={form.tint ?? "#ffc21a"} onChange={(event) => set("tint", event.target.value)} />
            </label>
          </div>
        </fieldset>

        {groups.length > 0 && (
          <fieldset>
            <legend className="label">{t("menuEditor.optionGroups")}</legend>
            <ul className="space-y-2">
              {groups.map((group) => {
                const on = form.groupIds.includes(group.id);
                return (
                  <li key={group.id}>
                    <label className={clsx("flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition-colors", on ? "bg-sand/60 ring-ink/30" : "ring-line hover:bg-sand/30")}>
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-ink"
                        checked={on}
                        onChange={() => set("groupIds", on ? form.groupIds.filter((id) => id !== group.id) : [...form.groupIds, group.id])}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          {pick(group.nameEn, group.nameAr)} <span className="font-normal text-stone">· {t(ruleKey(group), { min: num(group.min), max: num(group.max) })}</span>
                        </span>
                        <span className="block truncate text-xs text-stone">{group.options.map((option) => pick(option.nameEn, option.nameAr)).join(" · ")}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}

        <div className="flex items-center justify-between rounded-xl bg-sand/50 p-3">
          <span className="text-sm font-semibold">{form.available ? t("menuEditor.available") : t("menuEditor.soldOut")}</span>
          <Switch checked={form.available} onChange={(value) => set("available", value)} label={t("menuEditor.available")} />
        </div>
      </div>

      <footer className="flex items-center gap-2 border-t border-line px-6 py-4">
        {form.id && (
          <button type="button" onClick={remove} disabled={pending} className="btn-ghost px-3 text-[#a8360f]">
            {t("common.delete")}
          </button>
        )}
        <p role="alert" className="flex-1 text-sm text-[#a8360f]">
          {error && t(error)}
        </p>
        <button type="button" onClick={close} className="btn-outline">
          {t("common.cancel")}
        </button>
        <button type="submit" disabled={pending} className="btn-primary min-w-24">
          {pending ? t("common.saving") : t("common.save")}
        </button>
      </footer>
    </form>
  );
};

type PhotoFieldProps = { photo: string | null; restaurantId: string; onUploaded: (path: string) => void; onRemove: () => void };

/** Uploads straight from the browser to Storage; the item only points at it once saved. */
const PhotoField = ({ photo, restaurantId, onUploaded, onRemove }: PhotoFieldProps) => {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [failed, setFailed] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    setFailed(false);
    try {
      const blob = await preparePhoto(file);
      const path = newPhotoPath(restaurantId);
      const { error } = await supabaseBrowser()
        .storage.from(PHOTO_BUCKET)
        .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (error) throw error;
      onUploaded(path);
    } catch (cause) {
      console.error(cause);
      setFailed(true);
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <fieldset>
      <legend className="label">{t("menuEditor.photo")}</legend>
      <div className="flex items-center gap-4">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-sand ring-1 ring-line">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl(photo)} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <svg viewBox="0 0 24 24" className="absolute inset-0 m-auto size-8 text-stone" aria-hidden>
              <path d="M4 7h3l2-2h6l2 2h3v12H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          )}
          {uploading && <span className="absolute inset-0 animate-pulse bg-cream/70" aria-hidden />}
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-xs text-stone">{t("menuEditor.photoHint")}</p>
          <div className="flex flex-wrap gap-2">
            <label className={clsx("btn-outline cursor-pointer px-3 py-1.5 text-xs", uploading && "pointer-events-none opacity-60")}>
              {uploading ? t("menuEditor.photoUploading") : photo ? t("menuEditor.photoReplace") : t("menuEditor.photoUpload")}
              <input
                ref={input}
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                }}
              />
            </label>
            {photo && !uploading && (
              <button type="button" onClick={onRemove} className="btn-ghost px-3 py-1.5 text-xs text-[#a8360f]">
                {t("menuEditor.photoRemove")}
              </button>
            )}
          </div>
          {failed && (
            <p role="alert" className="text-xs text-[#a8360f]">
              {t("menuEditor.photoError")}
            </p>
          )}
        </div>
      </div>
    </fieldset>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="label">{label}</span>
    {children}
  </label>
);

const ArtChoice = ({ selected, label, tint, onSelect, children }: { selected: boolean; label: string; tint: string | null; onSelect: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={selected}
    onClick={onSelect}
    className={clsx(
      "flex aspect-square items-center justify-center overflow-hidden rounded-xl p-1.5 ring-1 ring-line transition-transform hover:scale-105",
      selected && "ring-2 ring-ink ring-offset-2 ring-offset-cream",
    )}
    style={{ background: tint ?? "var(--color-sand)" }}
  >
    {children}
  </button>
);
