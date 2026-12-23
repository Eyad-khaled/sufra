import type { Metadata } from "next";
import { KitchenBoard } from "@/components/staff/KitchenBoard";
import { requireStaff } from "@/lib/auth/session";
import { getLocale } from "@/lib/i18n/server";
import { requestTime } from "@/lib/clock";
import { getMenu, getRestaurant } from "@/lib/queries";
import { loadStaffSnapshot } from "@/lib/staff-snapshot";

export const metadata: Metadata = { title: "Kitchen" };

export default async function KitchenPage() {
  const { user, membership } = await requireStaff(["owner", "manager", "kitchen"], "/kitchen");
  const [restaurant, menu, locale, initial] = await Promise.all([
    getRestaurant(membership.restaurantId),
    getMenu(membership.restaurantId),
    getLocale(),
    loadStaffSnapshot(membership.restaurantId, requestTime()),
  ]);
  if (!restaurant) throw new Error("Restaurant not found");
  return (
    <KitchenBoard
      locale={locale}
      arabicDigits={restaurant.arabicDigits}
      restaurantName={locale === "ar" ? restaurant.nameAr : restaurant.nameEn}
      role={membership.role}
      device={user.anonymous}
      items={menu.items.map(({ id, nameEn, nameAr, categoryId }) => ({ id, nameEn, nameAr, categoryId }))}
      categories={menu.categories}
      initial={initial}
    />
  );
}
