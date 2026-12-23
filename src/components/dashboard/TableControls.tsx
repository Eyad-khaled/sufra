"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { addTable, deleteTable, rotateTableToken } from "@/lib/owner-actions";

const ERRORS: Record<string, MessageKey> = { busy: "tables.busy", duplicate: "tables.duplicate", label: "menuEditor.error.name" };

export const PrintButton = () => {
  const { t } = useI18n();
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary gap-2">
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
        <path d="M7 9V3h10v6M7 17H4v-6a2 2 0 012-2h12a2 2 0 012 2v6h-3M7 14h10v7H7z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      {t("tables.print")}
    </button>
  );
};

export const TableActions = ({ id, label, url }: { id: string; label: string; url: string }) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(ERRORS[result.error ?? ""] ?? "menuEditor.error.generic");
    });

  return (
    <div className="print:hidden">
      <div className="mt-3 flex flex-wrap gap-1.5">
        <a href={url} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-xs">
          {t("tables.open")}
        </a>
        <button
          type="button"
          className="btn-outline px-3 py-1.5 text-xs"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
        >
          {copied ? t("tables.copied") : t("tables.copy")}
        </button>
        <button
          type="button"
          disabled={pending}
          title={t("tables.rotateHint")}
          className="btn-outline px-3 py-1.5 text-xs"
          onClick={() => {
            if (window.confirm(t("tables.rotateConfirm", { label }))) run(() => rotateTableToken(id));
          }}
        >
          {t("tables.rotate")}
        </button>
        <button
          type="button"
          disabled={pending}
          className="btn-ghost px-3 py-1.5 text-xs text-[#a8360f]"
          onClick={() => {
            if (window.confirm(t("tables.deleteConfirm", { label }))) run(() => deleteTable(id));
          }}
        >
          {t("common.delete")}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-[#a8360f]">
          {t(error)}
        </p>
      )}
    </div>
  );
};

export const AddTableForm = ({ zones }: { zones: string[] }) => {
  const { t } = useI18n();
  const [label, setLabel] = useState("");
  const [zone, setZone] = useState(zones[0] ?? "");
  const [seats, setSeats] = useState(4);
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="card flex flex-wrap items-end gap-3 p-4 print:hidden"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          setError(null);
          const result = await addTable({ label, zone, seats });
          if (result.ok) setLabel("");
          else setError(ERRORS[result.error] ?? "menuEditor.error.generic");
        });
      }}
    >
      <label className="w-28">
        <span className="label">{t("tables.label")}</span>
        <input className="field" value={label} onChange={(event) => setLabel(event.target.value)} maxLength={12} required />
      </label>
      <label className="w-40">
        <span className="label">{t("tables.zone")}</span>
        <input className="field" list="table-zones" value={zone} onChange={(event) => setZone(event.target.value)} maxLength={24} />
        <datalist id="table-zones">
          {zones.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      </label>
      <label className="w-24">
        <span className="label">{t("tables.seats")}</span>
        <input className="field tabular" type="number" min={1} max={30} value={seats} onChange={(event) => setSeats(Number(event.target.value) || 1)} />
      </label>
      <button type="submit" disabled={pending} className="btn-primary">
        {t("tables.add")}
      </button>
      {error && (
        <p role="alert" className="basis-full text-sm text-[#a8360f]">
          {t(error)}
        </p>
      )}
    </form>
  );
};
