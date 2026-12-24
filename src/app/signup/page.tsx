import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { getMemberships, getUser, homeForRole, isDemoUser } from "@/lib/auth/session";
import { I18nProvider } from "@/lib/i18n/client";
import { translator } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Open your restaurant" };

export default async function SignupPage() {
  const current = await getUser();
  // A demo session counts as signed out here: signing up leaves the demo.
  const user = current && !isDemoUser(current) ? current : null;
  const membership = user ? (await getMemberships(user.id))[0] : undefined;
  if (membership) redirect(homeForRole(membership.role));
  const locale = await getLocale();

  return (
    <I18nProvider locale={locale}>
      <AuthShell locale={locale} t={translator(locale)}>
        <SignupForm signedIn={!!user} />
      </AuthShell>
    </I18nProvider>
  );
}
