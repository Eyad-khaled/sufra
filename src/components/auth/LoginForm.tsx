"use client";

import { useActionState } from "react";
import { demoLogin, login, resendConfirmation, type AuthState } from "@/lib/auth/actions";
import { PasswordInput } from "./PasswordInput";
import { useI18n } from "@/lib/i18n/client";

export const LoginForm = ({ next, demoPassword, notice }: { next: string | null; demoPassword: string; notice: "confirmFailed" | "inDemo" | null }) => {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<AuthState, FormData>(login, undefined);
  const [resent, resend, resending] = useActionState<AuthState, FormData>(resendConfirmation, undefined);
  const unconfirmedEmail = state?.error === "notConfirmed" ? state.email : undefined;

  return (
    <>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{t("auth.loginTitle")}</h1>
      <p className="mt-2 text-stone">{t("auth.loginSubtitle")}</p>

      <form action={action} className="mt-8 space-y-4">
        {next && <input type="hidden" name="next" value={next} />}
        <label className="block">
          <span className="label">{t("auth.email")}</span>
          <input className="field py-3" type="email" name="email" autoComplete="email" dir="ltr" required />
        </label>
        <label className="block">
          <span className="label">{t("auth.password")}</span>
          <PasswordInput name="password" autoComplete="current-password" required />
        </label>
        {!state?.error && notice && (
          <p role={notice === "inDemo" ? "status" : "alert"} className={notice === "inDemo" ? "rounded-xl bg-sand px-3 py-2 text-sm" : "rounded-xl bg-[#a8360f]/10 px-3 py-2 text-sm text-[#a8360f]"}>
            {t(`auth.${notice}`)}
          </p>
        )}
        {state?.error && !unconfirmedEmail && (
          <p role="alert" className="rounded-xl bg-[#a8360f]/10 px-3 py-2 text-sm text-[#a8360f]">
            {t(`auth.${state.error}`)}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full py-3">
          {pending ? "…" : t("auth.login")}
        </button>
      </form>

      {unconfirmedEmail && (
        <form action={resend} className="mt-4 rounded-xl bg-sand p-3 text-sm">
          <input type="hidden" name="email" value={unconfirmedEmail} />
          <p role="alert">{t("auth.notConfirmed", { email: unconfirmedEmail })}</p>
          {resent?.error === "resent" || resent?.error === "resendWait" ? (
            <p role="status" className="mt-2 font-semibold">
              {t(`auth.${resent.error}`)}
            </p>
          ) : (
            <button type="submit" disabled={resending} className="btn-outline mt-3 px-3.5 py-2 text-sm">
              {resending ? "…" : t("auth.resend")}
            </button>
          )}
        </form>
      )}

      <p className="mt-6 text-sm text-stone">
        {t("auth.noAccount")}{" "}
        <a href="/signup" className="font-semibold text-ink underline underline-offset-4">
          {t("auth.createAccount")}
        </a>
      </p>

      <div className="mt-10 rounded-2xl bg-cream p-4 ring-1 ring-line">
        <p className="text-sm font-semibold">{t("auth.tryDemo")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["owner", "kitchen", "waiter"] as const).map((role) => (
            <form key={role} action={demoLogin}>
              <input type="hidden" name="role" value={role} />
              <input type="hidden" name="restaurant" value="ooze" />
              <button type="submit" className="btn-outline px-3.5 py-2 text-sm">
                {t("auth.demoAs", { role: t(`auth.role.${role}`) })}
              </button>
            </form>
          ))}
        </div>
        <p className="mt-3 text-xs text-stone">{t("auth.demoNote", { password: demoPassword })}</p>
      </div>
    </>
  );
};
