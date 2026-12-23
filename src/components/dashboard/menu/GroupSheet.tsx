"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { deleteGroup, saveGroup } from "@/lib/owner-actions";
import { Icon } from "./icons";

export type GroupDraft = {
  id?: string;
  nameEn: string;
  nameAr: string;
  min: number;
  max: number;
  options: { id?: string; nameEn: string; nameAr: string; price: string }[];
};

const ERRORS: Record<string, MessageKey> = { name: "menuEditor.error.name", options: "menuEditor.error.options", price: "menuEditor.error.price" };

export const GroupSheet = ({ draft, usedBy, onDone }: { draft: GroupDraft; usedBy: number; onDone: () => void }) => {
  const { t, num, pick, dir } = useI18n();
  const [form, setForm] = useState(draft);
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();

  const setOption = (index: number, patch: Partial<GroupDraft["options"][number]>) =>
    setForm((current) => ({ ...current, options: current.options.map((option, i) => (i === index ? { ...option, ...patch } : option)) }));
  const filled = form.options.filter((option) => option.nameEn.trim() || option.nameAr.trim()).length;

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveGroup({ ...form, options: form.options.map((option) => ({ ...option, price: option.price.trim() || "0" })) });
      if (result.ok) onDone();
      else setError(ERRORS[result.error] ?? "menuEditor.error.generic");
    });
  };

  const remove = () => {
    if (!form.id || !window.confirm(t("menuEditor.deleteConfirm", { name: pick(form.nameEn, form.nameAr) }))) return;
    startTransition(async () => {
      const result = await deleteGroup(form.id!);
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
        <div>
          <h2 className="font-display text-xl font-bold">{form.id ? t("menuEditor.editGroup") : t("menuEditor.newGroup")}</h2>
          {form.id && <p className="text-xs text-stone">{usedBy ? t("menuEditor.usedBy", { n: num(usedBy) }) : t("menuEditor.notUsed")}</p>}
        </div>
        <button type="button" onClick={onDone} className="btn-ghost px-3 py-1.5">
          {t("common.close")}
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-x-hidden overflow-y-auto px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("menuEditor.nameEn")}</span>
            <input className="field" dir="ltr" value={form.nameEn} onChange={(event) => setForm({ ...form, nameEn: event.target.value })} maxLength={40} />
          </label>
          <label className="block">
            <span className="label">{t("menuEditor.nameAr")}</span>
            <input className="field" dir="rtl" lang="ar" value={form.nameAr} onChange={(event) => setForm({ ...form, nameAr: event.target.value })} maxLength={40} />
          </label>
          <label className="block">
            <span className="label">{t("menuEditor.min")}</span>
            <input
              className="field tabular"
              type="number"
              min={0}
              max={form.max}
              value={form.min}
              onChange={(event) => setForm({ ...form, min: Math.max(0, Math.min(form.max, Number(event.target.value) || 0)) })}
            />
          </label>
          <label className="block">
            <span className="label">{t("menuEditor.max")}</span>
            <input
              className="field tabular"
              type="number"
              min={1}
              max={Math.max(1, filled)}
              value={form.max}
              onChange={(event) => {
                const max = Math.max(1, Number(event.target.value) || 1);
                setForm({ ...form, max, min: Math.min(form.min, max) });
              }}
            />
          </label>
        </div>

        <fieldset>
          <legend className="label">{t("menuEditor.options")}</legend>
          <ul className="space-y-2">
            {form.options.map((option, index) => (
              <li key={option.id ?? `new-${index}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_5.5rem_auto] items-center gap-2">
                <input className="field" dir="ltr" aria-label={t("menuEditor.optionNameEn")} placeholder={t("menuEditor.optionNameEn")} value={option.nameEn} onChange={(event) => setOption(index, { nameEn: event.target.value })} />
                <input className="field" dir="rtl" lang="ar" aria-label={t("menuEditor.optionNameAr")} placeholder={t("menuEditor.optionNameAr")} value={option.nameAr} onChange={(event) => setOption(index, { nameAr: event.target.value })} />
                <input className="field tabular" dir="ltr" inputMode="decimal" aria-label={t("menuEditor.optionPrice")} placeholder={t("menuEditor.optionPrice")} value={option.price} onChange={(event) => setOption(index, { price: event.target.value })} />
                <button
                  type="button"
                  aria-label={t("menuEditor.removeOption")}
                  onClick={() => setForm({ ...form, options: form.options.filter((_, i) => i !== index) })}
                  className="btn-ghost size-10 p-0 text-stone"
                >
                  <Icon name="close" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setForm({ ...form, options: [...form.options, { nameEn: "", nameAr: "", price: "" }] })}
            className="btn-outline mt-3 gap-2 py-2 text-sm"
          >
            <Icon name="plus" />
            {t("menuEditor.addOption")}
          </button>
        </fieldset>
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
