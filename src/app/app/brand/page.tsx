import type { Metadata } from "next";
import { BrandEditor } from "@/components/dashboard/BrandEditor";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { getMenu, getRestaurant, getTables } from "@/lib/queries";

export const metadata: Metadata = { title: "Brand" };

export default async function BrandPage() {
  const { membership } = await requireStaff(["owner", "manager"], "/app/brand");
  const [restaurant, tables, menu] = await Promise.all([getRestaurant(membership.restaurantId), getTables(membership.restaurantId), getMenu(membership.restaurantId)]);
  if (!restaurant) throw new Error("Restaurant not found");
  const locale = await getLocale();
  const { t } = makeI18n(locale, restaurant.arabicDigits);
  const table = tables[0];

  return (
    <>
      <PageHeader title={t("brand.title")} subtitle={t("brand.subtitle")} />
      <BrandEditor restaurant={restaurant} menu={menu} table={{ label: table?.label ?? "1", token: table?.token ?? "preview" }} />
    </>
  );
}
