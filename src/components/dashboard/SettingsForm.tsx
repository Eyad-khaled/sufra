"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import { Switch } from "@/components/ui/Switch";
import { useI18n } from "@/lib/i18n/client";
import type { RestaurantPublic } from "@/lib/menu/types";
import { computeTotals } from "@/lib/menu/pricing";
import { saveSettings, type SettingsInput } from "@/lib/owner-actions";

const EXAMPLE_SUBTOTAL = 50_000;

export const SettingsForm = ({ restaurant }: { restaurant: RestaurantPublic }) => {
  const { t, money } = useI18n();
  const initial: SettingsInput = {
    nameEn: restaurant.nameEn,
    nameAr: restaurant.nameAr,
    taglineEn: restaurant.taglineEn,
    taglineAr: restaurant.taglineAr,
    guestIdentity: restaurant.guestIdentity,
    defaultLocale: restaurant.defaultLocale,
    arabicDigits: restaurant.arabicDigits,
    servicePct: restaurant.servicePct,
    vatPct: restaurant.vatPct,
  };
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof SettingsInput>(key: K, value: SettingsInput[K]) => {
    setStatus("idle");
    setForm((current) => ({ ...current, [key]: value }));
  };
  const example = computeTotals(EXAMPLE_SUBTOTAL, form.servicePct, form.vatPct);

  return (
    <form
      className="max-w-3xl space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await saveSettings(form);
          setStatus(result.ok ? "saved" : "error");
        });
      }}
    >
      <Card title={t("settings.identity")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label={t("settings.nameEn")} value={form.nameEn} onChange={(value) => set("nameEn", value)} dir="ltr" max={60} />
          <Text label={t("settings.nameAr")} value={form.nameAr} onChange={(value) => set("nameAr", value)} dir="rtl" max={60} />
          <Text label={t("settings.taglineEn")} value={form.taglineEn} onChange={(value) => set("taglineEn", value)} dir="ltr" max={120} />
          <Text label={t("settings.taglineAr")} value={form.taglineAr} onChange={(value) => set("taglineAr", value)} dir="rtl" max={120} />
        </div>
      </Card>

      <Card title={t("settings.guests")}>
        <div role="radiogroup" aria-label={t("settings.guests")} className="grid gap-3 sm:grid-cols-2">
          {(["optional", "required"] as const).map((mode) => {
            const active = form.guestIdentity === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set("guestIdentity", mode)}
                className={clsx("rounded-2xl p-4 text-start ring-1 transition-colors", active ? "bg-ink text-cream ring-ink" : "bg-cream ring-line hover:ring-ink/30")}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <span className={clsx("flex size-4 items-center justify-center rounded-full border-2", active ? "border-saffron" : "border-stone")} aria-hidden>
                    {active && <span className="size-1.5 rounded-full bg-saffron" />}
                  </span>
                  {mode === "optional" ? t("settings.guestOptional") : t("settings.guestRequired")}
                </span>
                <span className={clsx("mt-1.5 block text-sm", active ? "text-cream/75" : "text-stone")}>
                  {mode === "optional" ? t("settings.guestOptionalHint") : t("settings.guestRequiredHint")}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title={t("settings.money")} hint={t("settings.chargesHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Percent label={t("settings.service")} value={form.servicePct} onChange={(value) => set("servicePct", value)} />
          <Percent label={t("settings.vat")} value={form.vatPct} onChange={(value) => set("vatPct", value)} />
        </div>
        <p className="mt-4 rounded-xl bg-sand/60 px-4 py-3 text-sm">{t("settings.example", { sub: money(EXAMPLE_SUBTOTAL), total: money(example.total) })}</p>
      </Card>

      <Card title={t("settings.language")} hint={t("settings.languageHint")}>
        <div className="flex flex-wrap items-center gap-6">
          <div role="radiogroup" aria-label={t("settings.defaultLocale")} className="flex rounded-full bg-sand p-1">
            {(["en", "ar"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={form.defaultLocale === value}
                onClick={() => set("defaultLocale", value)}
                className={clsx("rounded-full px-4 py-1.5 text-sm font-semibold", form.defaultLocale === value ? "bg-cream shadow-sm" : "text-ink-soft")}
              >
                {value === "en" ? t("common.english") : t("common.arabic")}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-3 text-sm">
            <Switch checked={form.arabicDigits} onChange={(value) => set("arabicDigits", value)} label={t("settings.arabicDigits")} />
            {t("settings.arabicDigits")}
          </label>
        </div>
      </Card>

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-2xl bg-paper/90 py-2 backdrop-blur">
        <p role="status" className={clsx("text-sm", status === "error" ? "text-[#a8360f]" : "text-olive")}>
          {status === "saved" && t("common.saved")}
          {status === "error" && t("menuEditor.error.generic")}
        </p>
        <button type="submit" disabled={pending} className="btn-primary min-w-28">
          {pending ? t("common.saving") : t("common.save")}
        </button>
      </div>
    </form>
  );
};

const Card = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <section className="card p-5">
    <h2 className="font-display text-lg font-bold">{title}</h2>
    {hint && <p className="mb-1 text-xs text-stone">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

const Text = ({ label, value, onChange, dir, max }: { label: string; value: string; onChange: (value: string) => void; dir: "ltr" | "rtl"; max: number }) => (
  <label className="block">
    <span className="label">{label}</span>
    <input className="field" dir={dir} lang={dir === "rtl" ? "ar" : "en"} value={value} maxLength={max} onChange={(event) => onChange(event.target.value)} />
  </label>
);

const Percent = ({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) => (
  <label className="block">
    <span className="label">{label}</span>
    <span className="relative block">
      <input
        className="field pe-9 tabular"
        type="number"
        min={0}
        max={30}
        value={value}
        onChange={(event) => onChange(Math.max(0, Math.min(30, Math.round(Number(event.target.value) || 0))))}
      />
      <span className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-sm text-stone">%</span>
    </span>
  </label>
);
