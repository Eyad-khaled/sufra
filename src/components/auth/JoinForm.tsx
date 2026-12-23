"use client";

import { useActionState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { joinWithInvite, type JoinState } from "@/lib/team-actions";

type JoinFormProps = { code: string; defaultName: string; signedInAs: string | null; restaurant: string };

export const JoinForm = ({ code, defaultName, signedInAs, restaurant }: JoinFormProps) => {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<JoinState, FormData>(joinWithInvite, null);

  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="code" value={code} />
      {signedInAs ? (
        <p className="rounded-2xl bg-cream p-4 text-sm ring-1 ring-line">{t("join.withAccount", { name: signedInAs, restaurant })}</p>
      ) : (
        <label className="block">
          <span className="label">{t("join.name")}</span>
          <input className="field py-3" name="name" defaultValue={defaultName} maxLength={40} required autoComplete="off" />
        </label>
      )}
      {state?.error && (
        <p role="alert" className="rounded-xl bg-[#a8360f]/10 px-3 py-2 text-sm text-[#a8360f]">
          {t(state.error === "generic" ? "join.error" : state.error === "invalid" ? "join.invalid" : `join.${state.error}`)}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? t("join.joining") : t("join.button")}
      </button>
    </form>
  );
};
