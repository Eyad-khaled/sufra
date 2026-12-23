import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { JoinForm } from "@/components/auth/JoinForm";
import { getUser } from "@/lib/auth/session";
import { I18nProvider } from "@/lib/i18n/client";
import { translator, type MessageKey } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join", robots: { index: false } };

/** Where a staff invite link lands: on the kitchen tablet, a waiter's phone, a manager's laptop. */
export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const locale = await getLocale();
  const t = translator(locale);
  const db = await supabaseServer();
  const [{ data }, user] = await Promise.all([db.rpc("staff_invite_info", { p_code: code }), getUser()]);
  const invite = data?.[0];
  const restaurant = invite ? (locale === "ar" ? invite.name_ar : invite.name_en) : "";

  return (
    <I18nProvider locale={locale}>
      <AuthShell locale={locale} t={t}>
        {invite ? (
          <>
            <h1 className="font-display text-4xl font-extrabold tracking-tight">{t("join.title", { restaurant })}</h1>
            <p className="mt-2 text-stone">{t("join.as", { role: t(`staff.role.${invite.role}` as MessageKey) })}</p>
            <JoinForm
              code={code}
              defaultName={invite.label}
              signedInAs={user ? user.name || user.email || null : null}
              restaurant={restaurant}
            />
          </>
        ) : (
          <>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">{t("join.invalid")}</h1>
            <p className="mt-3 text-stone">{t("join.invalidHint")}</p>
          </>
        )}
      </AuthShell>
    </I18nProvider>
  );
}
