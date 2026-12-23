import type { Metadata } from "next";
import { MenuEditor } from "@/components/dashboard/menu/MenuEditor";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ART_LIBRARY, artKeyFor } from "@/lib/art/library";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { getMenu, getRestaurant } from "@/lib/queries";

export const metadata: Metadata = { title: "Menu" };

export default async function MenuPage() {
  const { membership } = await requireStaff(["owner", "manager"], "/app/menu");
  const restaurant = await getRestaurant(membership.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");
  const locale = await getLocale();
  const { t, num } = makeI18n(locale, restaurant.arabicDigits);
  const menu = await getMenu(restaurant.id);
  const artKeys = Object.fromEntries(menu.items.map((item) => [item.id, artKeyFor(item.art)]));

  return (
    <>
      <PageHeader
        title={t("menuEditor.title")}
        subtitle={`${t("menuEditor.itemsN", { n: num(menu.items.length) })} · ${t("menuEditor.categories")}: ${num(menu.categories.length)}`}
      />
      <MenuEditor menu={menu} library={ART_LIBRARY} artKeys={artKeys} theme={restaurant.theme} restaurantId={restaurant.id} isDemo={restaurant.isDemo} />
    </>
  );
}
