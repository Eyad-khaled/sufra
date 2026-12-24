"use client";

import { useActionState, useRef, useState } from "react";
import clsx from "clsx";
import { signup, type AuthState } from "@/lib/auth/actions";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { FONTS, PRESETS } from "@/lib/theme";
import { PasswordInput } from "./PasswordInput";

const STEPS: MessageKey[] = ["auth.step.you", "auth.step.place", "auth.step.look"];

/** Three short steps in one form; earlier steps stay mounted so their fields still submit. */
export const SignupForm = ({ signedIn }: { signedIn: boolean }) => {
  const { t, num } = useI18n();
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, undefined);
  const first = signedIn ? 1 : 0;
  const [step, setStep] = useState(first);
  const [preset, setPreset] = useState(PRESETS[0]!.key);
  const stepRefs = useRef<(HTMLFieldSetElement | null)[]>([]);
  // The error the person has already been sent back for, so it stops overriding the step.
  const [handled, setHandled] = useState<AuthState>(undefined);

  // A server error about the account sends the person back to that step.
  const errorStep = state?.error === "emailTaken" || state?.error === "weakPassword" ? 0 : null;
  const shownStep = errorStep !== null && state !== handled && step > errorStep && !pending ? errorStep : step;

  const goTo = (target: number) => {
    setHandled(state);
    setStep(Math.max(first, Math.min(2, target)));
  };

  const stepIsValid = (index: number) =>
    [...(stepRefs.current[index]?.querySelectorAll<HTMLInputElement>("input[required]") ?? [])].every((field) => field.checkValidity());

  /** Shows the browser's message on the first bad field of a step that is on screen. */
  const reportStep = (index: number) => {
    const fields = stepRefs.current[index]?.querySelectorAll<HTMLInputElement>("input[required]") ?? [];
    for (const field of fields) {
      if (!field.reportValidity()) return;
    }
  };

  const next = () => {
    if (!stepIsValid(shownStep)) return reportStep(shownStep);
    goTo(shownStep + 1);
  };

  return (
    <>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{t("auth.signupTitle")}</h1>
      <p className="mt-2 text-stone">{t("auth.signupSubtitle")}</p>

      <ol className="mt-8 flex items-center gap-2" aria-label={t("auth.signupTitle")}>
        {STEPS.map((key, index) => (
          <li key={key} className={clsx("flex flex-1 items-center gap-2", index < first && "hidden")} aria-current={index === shownStep ? "step" : undefined}>
            <span
              className={clsx(
                "font-display flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors",
                index < shownStep ? "bg-olive text-cream" : index === shownStep ? "bg-ink text-cream" : "bg-sand text-stone",
              )}
            >
              {num(index + 1 - first)}
            </span>
            <span className={clsx("text-sm font-semibold", index === shownStep ? "text-ink" : "text-stone")}>{t(key)}</span>
            {index < STEPS.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden />}
          </li>
        ))}
      </ol>

      <form
        action={action}
        className="mt-6"
        // Hidden steps would trip the browser's own check (it can't show a message on a hidden field), so each step is checked here.
        noValidate
        onSubmit={(event) => {
          if (shownStep < 2) {
            event.preventDefault();
            next();
            return;
          }
          const bad = [first, 1, 2].find((index) => !stepIsValid(index));
          if (bad === undefined) return;
          event.preventDefault();
          goTo(bad);
          setTimeout(() => reportStep(bad));
        }}
      >
        <fieldset ref={(element) => void (stepRefs.current[0] = element)} className={clsx("space-y-4", shownStep !== 0 && "hidden")} disabled={signedIn}>
          <Field label={t("auth.yourName")}>
            <input className="field py-3" name="name" autoComplete="name" required={!signedIn} />
          </Field>
          <Field label={t("auth.email")}>
            <input className="field py-3" type="email" name="email" autoComplete="email" dir="ltr" required={!signedIn} />
          </Field>
          <Field label={t("auth.password")} hint={t("auth.passwordHint")}>
            <PasswordInput name="password" autoComplete="new-password" minLength={8} required={!signedIn} />
          </Field>
        </fieldset>

        <fieldset ref={(element) => void (stepRefs.current[1] = element)} className={clsx("space-y-4", shownStep !== 1 && "hidden")}>
          <Field label={t("auth.restaurantNameEn")}>
            <input className="field py-3" name="nameEn" dir="ltr" required maxLength={60} />
          </Field>
          <Field label={t("auth.restaurantNameAr")}>
            <input className="field py-3" name="nameAr" dir="rtl" lang="ar" maxLength={60} />
          </Field>
          <Field label={t("auth.tableCount")}>
            <input className="field w-32 py-3 tabular" type="number" name="tables" min={1} max={60} defaultValue={8} />
          </Field>
        </fieldset>

        <fieldset ref={(element) => void (stepRefs.current[2] = element)} className={clsx("space-y-5", shownStep !== 2 && "hidden")}>
          <legend className="label">{t("auth.pickLook")}</legend>
          <input type="hidden" name="preset" value={preset} />
          <div role="radiogroup" aria-label={t("auth.pickLook")} className="grid grid-cols-3 gap-2.5">
            {PRESETS.map((option) => {
              const font = FONTS[option.theme.font];
              const active = preset === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPreset(option.key)}
                  className={clsx(
                    "relative overflow-hidden rounded-2xl p-3 text-start ring-1 ring-black/10 transition-transform hover:-translate-y-0.5",
                    `tex-${option.theme.texture}`,
                    active && "ring-2 ring-ink ring-offset-2 ring-offset-paper",
                  )}
                  style={{ background: option.theme.bg, color: option.theme.ink }}
                >
                  <span className="relative block text-sm leading-tight" style={{ fontFamily: `${font.latin}, ${font.arabic}`, fontWeight: font.weight }}>
                    {option.name}
                  </span>
                  <span className="relative mt-3 block h-3 w-10 rounded-full" style={{ background: option.theme.accent }} />
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-3 rounded-xl bg-cream p-3 text-sm ring-1 ring-line">
            <input type="checkbox" name="sample" defaultChecked className="size-4 accent-ink" />
            {t("auth.sampleMenu")}
          </label>
        </fieldset>

        {state?.error === "checkEmail" && (
          <p role="status" className="mt-4 rounded-xl bg-[#2f6b3a]/10 px-3 py-2 text-sm text-[#2f6b3a]">
            {t("auth.checkEmail")}
          </p>
        )}
        {state?.error && state.error !== "checkEmail" && (
          <p role="alert" className="mt-4 rounded-xl bg-[#a8360f]/10 px-3 py-2 text-sm text-[#a8360f]">
            {t(`auth.${state.error}`)}
          </p>
        )}

        <div className="mt-6 flex gap-2">
          {shownStep > first && (
            <button type="button" onClick={() => goTo(shownStep - 1)} className="btn-outline py-3">
              {t("common.back")}
            </button>
          )}
          <button type="submit" disabled={pending} className="btn-primary flex-1 py-3">
            {shownStep < 2 ? t("auth.next") : pending ? t("auth.creating") : t("auth.create")}
          </button>
        </div>
      </form>

      {!signedIn && (
        <p className="mt-6 text-sm text-stone">
          {t("auth.haveAccount")}{" "}
          <a href="/login" className="font-semibold text-ink underline underline-offset-4">
            {t("auth.login")}
          </a>
        </p>
      )}
    </>
  );
};

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="label">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-stone">{hint}</span>}
  </label>
);
