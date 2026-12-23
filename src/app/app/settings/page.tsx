import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SettingsForm } from "@/components/dashboard/SettingsForm";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { getRestaurant } from "@/lib/queries";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { membership } = await requireStaff(["owner", "manager"], "/app/settings");
  const restaurant = await getRestaurant(membership.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");
  const { t } = makeI18n(await getLocale(), restaurant.arabicDigits);
  return (
    <>
      <PageHeader title={t("settings.title")} />
      <SettingsForm restaurant={restaurant} />
    </>
  );
}
