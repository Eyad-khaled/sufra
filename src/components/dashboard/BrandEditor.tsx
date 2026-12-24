"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import { GuestApp } from "@/components/guest/GuestApp";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import type { Menu, RestaurantPublic } from "@/lib/menu/types";
import { saveTheme } from "@/lib/owner-actions";
import { contrastReport, FONT_KEYS, FONTS, LAYOUTS, PRESETS, RADII, TEXTURES, type Theme } from "@/lib/theme";

type BrandEditorProps = { restaurant: RestaurantPublic; menu: Menu; table: { label: string; token: string } };

const COLOR_FIELDS: { key: keyof Pick<Theme, "bg" | "surface" | "ink" | "muted" | "accent" | "accentInk">; label: MessageKey }[] = [
  { key: "bg", label: "brand.bg" },
  { key: "surface", label: "brand.surface" },
  { key: "ink", label: "brand.ink" },
  { key: "muted", label: "brand.muted" },
  { key: "accent", label: "brand.accent" },
  { key: "accentInk", label: "brand.accentInk" },
];

const PAIR_LABELS: MessageKey[] = ["brand.pair.text", "brand.pair.cards", "brand.pair.button"];
const RADIUS_PX = { sharp: 3, soft: 10, round: 20 } as const;
const same = (a: Theme, b: Theme) => JSON.stringify(a) === JSON.stringify(b);

export const BrandEditor = ({ restaurant, menu, table }: BrandEditorProps) => {
  const { t, num, locale } = useI18n();
  const saved = restaurant.theme;
  const [theme, setTheme] = useState<Theme>(saved);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [pending, startTransition] = useTransition();
  const [justSaved, setJustSaved] = useState(false);
  const dirty = !same(theme, saved);
  const set = <K extends keyof Theme>(key: K, value: Theme[K]) => setTheme((current) => ({ ...current, [key]: value }));
  const report = contrastReport(theme);

  const save = () =>
    startTransition(async () => {
      const result = await saveTheme(theme);
      if (result.ok) {
        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 1800);
      }
    });

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-8 pb-24">
        <Section title={t("brand.presets")}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PRESETS.map((preset) => {
              const active = same(preset.theme, theme);
              const font = FONTS[preset.theme.font];
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(preset.theme)}
                  className={clsx(
                    "group relative overflow-hidden rounded-2xl p-3 text-start ring-1 ring-black/10 transition-transform hover:-translate-y-0.5",
                    active && "ring-2 ring-ink ring-offset-2 ring-offset-paper",
                    `tex-${preset.theme.texture}`,
                  )}
                  style={{ background: preset.theme.bg, color: preset.theme.ink }}
                >
                  <span className="relative block text-lg leading-tight" style={{ fontFamily: `${font.latin}, ${font.arabic}`, fontWeight: font.weight }}>
                    {preset.name}
                  </span>
                  <span className="relative mt-3 flex items-end gap-1.5">
                    <span className="h-10 flex-1" style={{ background: preset.theme.surface, borderRadius: RADIUS_PX[preset.theme.radius] }} />
                    <span className="h-6 w-10" style={{ background: preset.theme.accent, borderRadius: RADIUS_PX[preset.theme.radius] }} />
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title={t("brand.colors")}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_FIELDS.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-3 rounded-2xl bg-cream p-2.5 ring-1 ring-line">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/10" style={{ background: theme[key] }}>
                  <input type="color" className="absolute inset-0 size-full cursor-pointer opacity-0" value={theme[key]} onChange={(event) => set(key, event.target.value)} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t(label)}</span>
                  <input
                    className="w-full bg-transparent font-mono text-xs text-stone uppercase outline-none focus:text-ink"
                    dir="ltr"
                    aria-label={t(label)}
                    value={theme[key]}
                    onChange={(event) => {
                      const value = event.target.value.trim();
                      if (/^#[0-9a-f]{6}$/i.test(value)) set(key, value);
                    }}
                    maxLength={7}
                  />
                </span>
              </label>
            ))}
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3" aria-label={t("brand.contrast")}>
            {report.map((pair, index) => {
              const good = pair.ratio >= 4.5;
              return (
                <li key={pair.pair} className={clsx("flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm", good ? "bg-olive/10" : "bg-[#a8360f]/10")}>
                  <span className={clsx("flex size-6 shrink-0 items-center justify-center rounded-full text-cream", good ? "bg-olive" : "bg-[#a8360f]")} aria-hidden>
                    <svg viewBox="0 0 16 16" className="size-3.5">
                      <path d={good ? "M3.5 8.5 6.5 11.5 12.5 4.5" : "M8 4v5M8 11.5v.5"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{t(PAIR_LABELS[index]!)}</span>
                    <span className="block text-xs text-stone">
                      {num(Math.round(pair.ratio * 10) / 10)}:1 · {good ? t("brand.contrastGood") : t("brand.contrastLow")}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section title={t("brand.type")}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {FONT_KEYS.map((key) => {
              const font = FONTS[key];
              return (
                <Choice key={key} active={theme.font === key} onClick={() => set("font", key)}>
                  <span className="block text-3xl leading-none" style={{ fontFamily: `${font.latin}, ${font.arabic}`, fontWeight: font.weight }}>
                    Aa <span lang="ar">أب</span>
                  </span>
                  <span className="mt-2 block text-xs text-stone">{t(`brand.font.${key}`)}</span>
                </Choice>
              );
            })}
          </div>
        </Section>

        <div className="grid gap-8 lg:grid-cols-3">
          <Section title={t("brand.layout")}>
            <div className="grid grid-cols-3 gap-2">
              {LAYOUTS.map((layout) => (
                <Choice key={layout} active={theme.layout === layout} onClick={() => set("layout", layout)}>
                  <LayoutGlyph layout={layout} />
                  <span className="mt-2 block text-xs">{t(`brand.layout.${layout}`)}</span>
                </Choice>
              ))}
            </div>
          </Section>
          <Section title={t("brand.radius")}>
            <div className="grid grid-cols-3 gap-2">
              {RADII.map((radius) => (
                <Choice key={radius} active={theme.radius === radius} onClick={() => set("radius", radius)}>
                  <span className="mx-auto block size-9 border-2 border-ink border-b-0 border-e-0" style={{ borderStartStartRadius: RADIUS_PX[radius] * 1.4 }} aria-hidden />
                  <span className="mt-2 block text-xs">{t(`brand.radius.${radius}`)}</span>
                </Choice>
              ))}
            </div>
          </Section>
          <Section title={t("brand.texture")}>
            <div className="grid grid-cols-4 gap-2">
              {TEXTURES.map((texture) => (
                <Choice key={texture} active={theme.texture === texture} onClick={() => set("texture", texture)}>
                  <span className={clsx("mx-auto block size-9 rounded-lg", `tex-${texture}`)} style={{ background: theme.bg, color: theme.ink }} aria-hidden />
                  <span className="mt-2 block text-xs">{t(`brand.texture.${texture}`)}</span>
                </Choice>
              ))}
            </div>
          </Section>
        </div>
      </div>

      <aside className="xl:sticky xl:top-6 xl:self-start">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{t("brand.preview")}</h2>
          <span className="text-xs text-stone">{t("common.table", { label: table.label })}</span>
        </div>
        <div className="mx-auto w-full max-w-[380px] rounded-[48px] bg-night p-3 shadow-[0_40px_80px_-40px_rgb(23_18_14/0.7)]">
          <div ref={setFrame} className="relative h-[min(740px,calc(100dvh-11rem))] min-h-[520px] overflow-hidden rounded-[38px] bg-black">
            <span className="pointer-events-none absolute start-1/2 top-2 z-[70] h-6 w-24 -translate-x-1/2 rounded-full bg-black rtl:translate-x-1/2" aria-hidden />
            {frame && (
              <GuestApp
                restaurant={{ ...restaurant, theme }}
                menu={menu}
                table={table}
                snapshot={{ orders: [], requests: [], soldOut: [], canReview: false, review: null }}
                locale={locale}
                savedIdentity={null}
                preview={{ frame }}
              />
            )}
          </div>
        </div>
        <p className="mt-3 text-center text-xs text-stone">{t("brand.previewNote")}</p>
      </aside>

      <div
        className={clsx(
          "fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-cream shadow-2xl transition-all duration-300 lg:start-[17.5rem]",
          dirty || justSaved ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0",
        )}
        role="status"
      >
        <span className="flex-1 text-sm font-semibold">{justSaved && !dirty ? t("common.saved") : t("brand.unsaved")}</span>
        {dirty && (
          <>
            <button type="button" onClick={() => setTheme(saved)} className="rounded-xl px-3 py-2 text-sm text-cream/80 hover:bg-white/10 hover:text-cream">
              {t("brand.discard")}
            </button>
            <button type="button" onClick={save} disabled={pending} className="btn-accent py-2">
              {pending ? t("common.saving") : t("common.save")}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h2 className="font-display mb-3 text-lg font-bold">{title}</h2>
    {children}
  </section>
);

const Choice = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={clsx("rounded-2xl bg-cream p-3 text-center ring-1 transition-colors", active ? "ring-2 ring-ink" : "ring-line hover:ring-ink/30")}
  >
    {children}
  </button>
);

const LayoutGlyph = ({ layout }: { layout: Theme["layout"] }) => (
  <svg viewBox="0 0 36 36" className="mx-auto size-9 text-ink" aria-hidden>
    {layout === "cards" && (
      <g fill="currentColor" opacity="0.85">
        <rect x="3" y="3" width="13" height="13" rx="3" />
        <rect x="20" y="3" width="13" height="13" rx="3" />
        <rect x="3" y="20" width="13" height="13" rx="3" />
        <rect x="20" y="20" width="13" height="13" rx="3" />
      </g>
    )}
    {layout === "list" && (
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M4 8h20M4 18h20M4 28h20" />
        <path d="M29 8h3M29 18h3M29 28h3" opacity="0.5" />
      </g>
    )}
    {layout === "poster" && (
      <g fill="currentColor" opacity="0.85">
        <rect x="3" y="3" width="30" height="20" rx="3" />
        <rect x="3" y="26" width="20" height="3" rx="1.5" />
        <rect x="3" y="31" width="12" height="2.5" rx="1.25" opacity="0.6" />
      </g>
    )}
  </svg>
);
