"use client";

import { useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { ProductArt } from "@/components/art/ProductArt";
import { Sheet } from "@/components/ui/Sheet";
import { Switch } from "@/components/ui/Switch";
import type { ArtEntry } from "@/lib/art/library";
import { useI18n } from "@/lib/i18n/client";
import type { Menu, MenuCategory, MenuItem, MenuOptionGroup } from "@/lib/menu/types";
import { toMajor } from "@/lib/money";
import { deleteCategory, moveCategory, moveItem, saveCategory } from "@/lib/owner-actions";
import { setItemAvailable } from "@/lib/staff-actions";
import type { Theme } from "@/lib/theme";
import { GroupSheet, type GroupDraft } from "./GroupSheet";
import { Icon } from "./icons";
import { ItemSheet, type ItemDraft } from "./ItemSheet";
import { ruleKey } from "./rules";

type MenuEditorProps = { menu: Menu; library: ArtEntry[]; artKeys: Record<string, string | null>; theme: Theme; restaurantId: string; isDemo: boolean };

export const MenuEditor = ({ menu, library, artKeys, theme, restaurantId, isDemo }: MenuEditorProps) => {
  const { t, pick, num, money, locale } = useI18n();
  const [tab, setTab] = useState<"items" | "groups">("items");
  const [query, setQuery] = useState("");
  const [itemDraft, setItemDraft] = useState<{ draft: ItemDraft; key: number } | null>(null);
  const [itemOpen, setItemOpen] = useState(false);
  const [groupDraft, setGroupDraft] = useState<{ draft: GroupDraft; key: number } | null>(null);
  const [groupOpen, setGroupOpen] = useState(false);
  const [availability, setAvailability] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();
  // Each opened sheet gets a fresh key so its form starts from the new draft.
  const sheetCount = useRef(0);

  const groups = Object.values(menu.groups);
  const usedBy = (groupId: string) => menu.items.filter((item) => item.groupIds.includes(groupId)).length;
  const needle = query.trim().toLowerCase();
  const matches = (item: MenuItem) => !needle || item.nameEn.toLowerCase().includes(needle) || item.nameAr.includes(needle);
  const isAvailable = (item: MenuItem) => availability[item.id] ?? item.available;

  const openItem = (item: MenuItem | null, categoryId?: string) => {
    setItemDraft({
      key: ++sheetCount.current,
      draft: item
        ? {
            id: item.id,
            categoryId: item.categoryId,
            nameEn: item.nameEn,
            nameAr: item.nameAr,
            descEn: item.descEn,
            descAr: item.descAr,
            price: String(toMajor(item.price)),
            tags: item.tags,
            artKey: artKeys[item.id] ?? null,
            tint: item.tint,
            photo: item.photo,
            groupIds: item.groupIds,
            available: isAvailable(item),
          }
        : { categoryId: categoryId ?? menu.categories[0]?.id ?? "", nameEn: "", nameAr: "", descEn: "", descAr: "", price: "", tags: [], artKey: null, tint: null, photo: null, groupIds: [], available: true },
    });
    setItemOpen(true);
  };

  const openGroup = (group: MenuOptionGroup | null) => {
    setGroupDraft({
      key: ++sheetCount.current,
      draft: group
        ? {
            id: group.id,
            nameEn: group.nameEn,
            nameAr: group.nameAr,
            min: group.min,
            max: group.max,
            options: group.options.map((option) => ({ id: option.id, nameEn: option.nameEn, nameAr: option.nameAr, price: String(toMajor(option.price)) })),
          }
        : { nameEn: "", nameAr: "", min: 1, max: 1, options: [{ nameEn: "", nameAr: "", price: "" }] },
    });
    setGroupOpen(true);
  };

  const toggleAvailable = (item: MenuItem, available: boolean) => {
    setAvailability((current) => ({ ...current, [item.id]: available }));
    startTransition(async () => {
      const result = await setItemAvailable(item.id, available);
      if (!result.ok) setAvailability((current) => ({ ...current, [item.id]: !available }));
    });
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label={t("menuEditor.title")} className="flex rounded-full bg-sand p-1">
          {(["items", "groups"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={clsx("rounded-full px-4 py-1.5 text-sm font-semibold transition-colors", tab === value ? "bg-cream text-ink shadow-sm" : "text-ink-soft hover:text-ink")}
            >
              {value === "items" ? t("menuEditor.items") : t("menuEditor.optionGroups")}
              <span className="ms-1.5 text-xs text-stone tabular">{num(value === "items" ? menu.items.length : groups.length)}</span>
            </button>
          ))}
        </div>
        {tab === "items" && (
          <label className="relative min-w-56 flex-1 sm:max-w-xs">
            <span className="sr-only">{t("menuEditor.search")}</span>
            <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-stone" />
            <input className="field ps-9" type="search" placeholder={t("menuEditor.search")} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        )}
        <p className="ms-auto flex items-center gap-2 text-xs text-stone">
          <span className="size-2 rounded-full bg-olive" aria-hidden />
          {t("menuEditor.liveNote")}
        </p>
      </div>

      {tab === "items" ? (
        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <CategoryIndex categories={menu.categories} items={menu.items} />
          <div className="space-y-8">
            {menu.categories.length === 0 && <p className="card p-10 text-center text-sm text-stone">{t("menuEditor.noCategories")}</p>}
            {menu.categories.map((category, index) => {
              const items = menu.items.filter((item) => item.categoryId === category.id && matches(item));
              if (needle && items.length === 0) return null;
              return (
                <CategorySection
                  key={category.id}
                  category={category}
                  first={index === 0}
                  last={index === menu.categories.length - 1}
                  count={items.length}
                  onAdd={() => openItem(null, category.id)}
                >
                  {items.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-stone">{t("menuEditor.empty")}</p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item, itemIndex) => {
                        const available = isAvailable(item);
                        return (
                          <li key={item.id} className={clsx("flex items-center gap-3 rounded-2xl bg-cream p-2.5 ring-1 ring-line", !available && "bg-sand/40")}>
                            <button
                              type="button"
                              onClick={() => openItem(item)}
                              className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1.5 transition-transform hover:scale-105"
                              style={{ background: item.tint ?? "var(--color-sand)" }}
                              aria-label={`${t("common.edit")} ${pick(item.nameEn, item.nameAr)}`}
                            >
                              {item.art ? (
                                <ProductArt art={item.art} className={clsx("h-full w-full", !available && "opacity-50 grayscale")} />
                              ) : (
                                <span className="font-display text-2xl font-extrabold opacity-70">{Array.from(pick(item.nameEn, item.nameAr))[0]}</span>
                              )}
                            </button>
                            <button type="button" onClick={() => openItem(item)} className="min-w-0 flex-1 text-start">
                              <span className="block truncate font-semibold">{pick(item.nameEn, item.nameAr)}</span>
                              <span className="block truncate text-xs text-stone">
                                <span lang={locale === "ar" ? "en" : "ar"}>{locale === "ar" ? item.nameEn : item.nameAr}</span>
                                {item.groupIds.length > 0 && ` · ${item.groupIds.map((id) => pick(menu.groups[id]?.nameEn ?? "", menu.groups[id]?.nameAr ?? "")).join(", ")}`}
                              </span>
                              {item.tags.length > 0 && (
                                <span className="mt-1 flex flex-wrap gap-1">
                                  {item.tags.map((tag) => (
                                    <span key={tag} className="rounded-full bg-sand px-2 py-0.5 text-[0.65rem] font-semibold text-ink-soft">
                                      {t(`tag.${tag}`)}
                                    </span>
                                  ))}
                                </span>
                              )}
                            </button>
                            <span className="hidden w-24 text-end font-semibold tabular sm:block">{money(item.price)}</span>
                            <div className="flex w-28 flex-col items-center gap-1">
                              <Switch checked={available} onChange={(value) => toggleAvailable(item, value)} label={`${pick(item.nameEn, item.nameAr)}: ${t("menuEditor.available")}`} />
                              <span className={clsx("text-[0.65rem] font-semibold", available ? "text-olive" : "text-[#a8360f]")}>{available ? t("menuEditor.available") : t("menuEditor.soldOut")}</span>
                            </div>
                            <div className="flex flex-col">
                              <IconButton label={t("menuEditor.moveUp")} icon="up" disabled={needle !== "" || itemIndex === 0} onClick={() => startTransition(async () => void (await moveItem(item.id, -1)))} />
                              <IconButton label={t("menuEditor.moveDown")} icon="down" disabled={needle !== "" || itemIndex === items.length - 1} onClick={() => startTransition(async () => void (await moveItem(item.id, 1)))} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CategorySection>
              );
            })}
          </div>
        </div>
      ) : (
        <div>
          <p className="mb-4 text-sm text-stone">{t("menuEditor.groupsHint")}</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => {
              const count = usedBy(group.id);
              return (
                <button key={group.id} type="button" onClick={() => openGroup(group)} className="card group flex flex-col p-5 text-start transition-shadow hover:shadow-[0_8px_30px_-12px_rgb(23_18_14/0.25)]">
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="font-display block text-lg font-bold">{pick(group.nameEn, group.nameAr)}</span>
                      <span className="text-xs text-stone">{t(ruleKey(group), { min: num(group.min), max: num(group.max) })}</span>
                    </span>
                    <Icon name="edit" className="size-4 text-stone transition-colors group-hover:text-ink" />
                  </span>
                  <span className="mt-4 flex flex-1 flex-col gap-1.5">
                    {group.options.map((option) => (
                      <span key={option.id} className="flex justify-between gap-3 text-sm">
                        <span className="truncate">{pick(option.nameEn, option.nameAr)}</span>
                        <span className="shrink-0 text-stone tabular">{option.price ? `+${money(option.price)}` : "—"}</span>
                      </span>
                    ))}
                  </span>
                  <span className="mt-4 border-t border-line pt-3 text-xs text-stone">{count ? t("menuEditor.usedBy", { n: num(count) }) : t("menuEditor.notUsed")}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => openGroup(null)}
              className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-stone transition-colors hover:border-ink/30 hover:text-ink"
            >
              <Icon name="plus" className="size-6" />
              <span className="font-semibold">{t("menuEditor.newGroup")}</span>
            </button>
          </div>
        </div>
      )}

      <Sheet open={itemOpen} onClose={() => setItemOpen(false)} label={t("menuEditor.editItem")} side="end" className="bg-cream sm:max-w-[34rem]">
        {itemDraft && <ItemSheet key={itemDraft.key} draft={itemDraft.draft} menu={menu} library={library} theme={theme} restaurantId={restaurantId} isDemo={isDemo} onDone={() => setItemOpen(false)} />}
      </Sheet>
      <Sheet open={groupOpen} onClose={() => setGroupOpen(false)} label={t("menuEditor.editGroup")} side="end" className="bg-cream sm:max-w-[34rem]">
        {groupDraft && <GroupSheet key={groupDraft.key} draft={groupDraft.draft} usedBy={groupDraft.draft.id ? usedBy(groupDraft.draft.id) : 0} onDone={() => setGroupOpen(false)} />}
      </Sheet>
    </>
  );
};

const IconButton = ({ label, icon, onClick, disabled, tone }: { label: string; icon: "up" | "down" | "edit" | "trash" | "plus"; onClick: () => void; disabled?: boolean; tone?: "danger" }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={onClick}
    className={clsx(
      "flex size-8 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-25",
      tone === "danger" ? "text-[#a8360f] hover:bg-[#a8360f]/10" : "text-stone hover:bg-sand hover:text-ink",
    )}
  >
    <Icon name={icon} />
  </button>
);

const CategoryIndex = ({ categories, items }: { categories: MenuCategory[]; items: MenuItem[] }) => {
  const { t, pick, num } = useI18n();
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <aside className="lg:sticky lg:top-6 lg:self-start">
      <p className="label px-1">{t("menuEditor.categories")}</p>
      <ul className="space-y-0.5">
        {categories.map((category) => (
          <li key={category.id}>
            <a href={`#cat-${category.id}`} className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium hover:bg-sand">
              <span className="truncate">{pick(category.nameEn, category.nameAr)}</span>
              <span className="text-xs text-stone tabular">{num(items.filter((item) => item.categoryId === category.id).length)}</span>
            </a>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 space-y-2 rounded-2xl bg-cream p-3 ring-1 ring-line"
        onSubmit={(event) => {
          event.preventDefault();
          if (!nameEn.trim() && !nameAr.trim()) return;
          startTransition(async () => {
            const result = await saveCategory({ nameEn, nameAr });
            if (result.ok) {
              setNameEn("");
              setNameAr("");
            }
          });
        }}
      >
        <p className="text-xs font-semibold">{t("menuEditor.newCategory")}</p>
        <input className="field py-2" dir="ltr" aria-label={t("menuEditor.nameEn")} placeholder={t("menuEditor.nameEn")} value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
        <input className="field py-2" dir="rtl" lang="ar" aria-label={t("menuEditor.nameAr")} placeholder={t("menuEditor.nameAr")} value={nameAr} onChange={(event) => setNameAr(event.target.value)} />
        <button type="submit" disabled={pending} className="btn-primary w-full py-2 text-sm">
          {t("common.add")}
        </button>
      </form>
    </aside>
  );
};

type CategorySectionProps = { category: MenuCategory; first: boolean; last: boolean; count: number; onAdd: () => void; children: React.ReactNode };

const CategorySection = ({ category, first, last, count, onAdd, children }: CategorySectionProps) => {
  const { t, pick, num, locale } = useI18n();
  const [renaming, setRenaming] = useState(false);
  const [nameEn, setNameEn] = useState(category.nameEn);
  const [nameAr, setNameAr] = useState(category.nameAr);
  const [pending, startTransition] = useTransition();
  const name = pick(category.nameEn, category.nameAr);

  return (
    <section id={`cat-${category.id}`} className="scroll-mt-6">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        {renaming ? (
          <form
            className="flex flex-1 flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const result = await saveCategory({ id: category.id, nameEn, nameAr });
                if (result.ok) setRenaming(false);
              });
            }}
          >
            <input className="field max-w-48 py-2" dir="ltr" aria-label={t("menuEditor.nameEn")} value={nameEn} onChange={(event) => setNameEn(event.target.value)} autoFocus />
            <input className="field max-w-48 py-2" dir="rtl" lang="ar" aria-label={t("menuEditor.nameAr")} value={nameAr} onChange={(event) => setNameAr(event.target.value)} />
            <button type="submit" disabled={pending} className="btn-primary py-2 text-sm">
              {t("common.save")}
            </button>
            <button type="button" onClick={() => setRenaming(false)} className="btn-ghost py-2 text-sm">
              {t("common.cancel")}
            </button>
          </form>
        ) : (
          <>
            <h2 className="font-display text-2xl font-extrabold">{name}</h2>
            <span className="text-sm text-stone" lang={locale === "ar" ? "en" : "ar"}>
              {locale === "ar" ? category.nameEn : category.nameAr}
            </span>
            <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-semibold text-ink-soft tabular">{t("menuEditor.itemsN", { n: num(count) })}</span>
            <span className="ms-auto flex items-center">
              <IconButton label={t("menuEditor.rename")} icon="edit" onClick={() => setRenaming(true)} />
              <IconButton label={t("menuEditor.moveUp")} icon="up" disabled={first || pending} onClick={() => startTransition(async () => void (await moveCategory(category.id, -1)))} />
              <IconButton label={t("menuEditor.moveDown")} icon="down" disabled={last || pending} onClick={() => startTransition(async () => void (await moveCategory(category.id, 1)))} />
              <IconButton
                label={t("common.delete")}
                icon="trash"
                tone="danger"
                onClick={() => {
                  if (window.confirm(t("menuEditor.deleteCategory", { name }))) startTransition(async () => void (await deleteCategory(category.id)));
                }}
              />
              <button type="button" onClick={onAdd} className="btn-outline ms-2 gap-1.5 py-1.5 text-sm">
                <Icon name="plus" />
                {t("menuEditor.newItem")}
              </button>
            </span>
          </>
        )}
      </header>
      {children}
    </section>
  );
};
