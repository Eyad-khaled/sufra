import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { getMemberships, getUser, homeForRole, isDemoUser } from "@/lib/auth/session";
import { DEMO_PASSWORD } from "@/lib/db/seed-data";
import { I18nProvider } from "@/lib/i18n/client";
import { translator } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getUser();
  // Someone still in the demo sees the form: signing in swaps the demo for their own account.
  const inDemo = !!user && isDemoUser(user);
  const membership = user && !inDemo ? (await getMemberships(user.id))[0] : undefined;
  if (membership) redirect(homeForRole(membership.role));

  const locale = await getLocale();
  const { next, confirm } = await searchParams;
  const safeNext = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null;

  return (
    <I18nProvider locale={locale}>
      <AuthShell locale={locale} t={translator(locale)}>
        <LoginForm next={safeNext} demoPassword={DEMO_PASSWORD} notice={confirm === "failed" ? "confirmFailed" : inDemo ? "inDemo" : null} />
      </AuthShell>
    </I18nProvider>
  );
}
