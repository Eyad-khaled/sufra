"use client";

import { useState, useTransition } from "react";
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
  groupIds: string[];
  available: boolean;
};

const SWATCHES = ["#ffc21a", "#ffe08a", "#e3261b", "#f6d2c4", "#fff8e7", "#dfe8d3", "#33402a", "#d8e6f6", "#1f6fd1", "#4a3428", "#3a2a22", "#9e1b3c"];

const ERRORS: Record<string, MessageKey> = { name: "menuEditor.error.name", price: "menuEditor.error.price", category: "menuEditor.error.generic" };

type ItemSheetProps = { draft: ItemDraft; menu: Menu; library: ArtEntry[]; theme: Theme; onDone: () => void };

export const ItemSheet = ({ draft, menu, library, theme, onDone }: ItemSheetProps) => {
  const { t, pick, num, dir } = useI18n();
  const [form, setForm] = useState(draft);
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();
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
      if (result.ok) onDone();
      else setError(ERRORS[result.error] ?? "menuEditor.error.generic");
    });
  };

  const remove = () => {
    if (!form.id || !window.confirm(t("menuEditor.deleteConfirm", { name: pick(form.nameEn, form.nameAr) }))) return;
    startTransition(async () => {
      const result = await deleteItem(form.id!);
      if (result.ok) onDone();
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
        <button type="button" onClick={onDone} className="btn-ghost px-3 py-1.5">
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
        <button type="button" onClick={onDone} className="btn-outline">
          {t("common.cancel")}
        </button>
        <button type="submit" disabled={pending} className="btn-primary min-w-24">
          {pending ? t("common.saving") : t("common.save")}
        </button>
      </footer>
    </form>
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
