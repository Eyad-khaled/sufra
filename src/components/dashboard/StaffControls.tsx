"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { createInvite, removeMember, revokeInvite } from "@/lib/team-actions";

const ERRORS: Record<string, MessageKey> = { "too-many": "staff.error.too-many", "not-allowed": "staff.error.not-allowed" };
const errorKey = (code: string): MessageKey => ERRORS[code] ?? "menuEditor.error.generic";

type InviteRole = "kitchen" | "waiter" | "manager";

export const InviteForm = ({ canInviteManagers }: { canInviteManagers: boolean }) => {
  const { t } = useI18n();
  const roles: InviteRole[] = canInviteManagers ? ["kitchen", "waiter", "manager"] : ["kitchen", "waiter"];
  const [role, setRole] = useState<InviteRole>("kitchen");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await createInvite({ role, label });
          if (result.ok) setLabel("");
          else setError(errorKey(result.error));
        });
      }}
    >
      <fieldset>
        <legend className="label">{t("staff.role")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {roles.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={role === option}
              onClick={() => setRole(option)}
              className={clsx(
                "rounded-2xl px-4 py-3 text-start ring-1 transition-colors",
                role === option ? "bg-ink text-cream ring-ink" : "bg-paper ring-line hover:bg-sand/60",
              )}
            >
              <span className="block text-sm font-semibold">{t(`staff.role.${option}`)}</span>
              <span className={clsx("block text-xs", role === option ? "text-cream/70" : "text-stone")}>{t(`staff.roleHint.${option}`)}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1">
          <span className="label">{t("staff.label")}</span>
          <input className="field" value={label} maxLength={40} placeholder={t("staff.labelPlaceholder")} onChange={(event) => setLabel(event.target.value)} />
        </label>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? t("common.saving") : t("staff.create")}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-[#a8360f]">
          {t(error)}
        </p>
      )}
    </form>
  );
};

export const InviteActions = ({ code, url }: { code: string; url: string }) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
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
      <button type="button" disabled={pending} className="btn-ghost px-3 py-1.5 text-xs text-[#a8360f]" onClick={() => startTransition(async () => void (await revokeInvite(code)))}>
        {t("staff.revoke")}
      </button>
    </div>
  );
};

export const RemoveMemberButton = ({ userId, name }: { userId: string; name: string }) => {
  const { t } = useI18n();
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        disabled={pending}
        className="btn-ghost px-3 py-1.5 text-xs text-[#a8360f]"
        onClick={() => {
          if (!window.confirm(t("staff.removeConfirm", { name }))) return;
          startTransition(async () => {
            const result = await removeMember(userId);
            if (!result.ok) setError(errorKey(result.error));
          });
        }}
      >
        {t("staff.remove")}
      </button>
      {error && (
        <p role="alert" className="text-xs text-[#a8360f]">
          {t(error)}
        </p>
      )}
    </div>
  );
};
