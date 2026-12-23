import type { Metadata } from "next";
import { FloorView } from "@/components/staff/FloorView";
import { requireStaff } from "@/lib/auth/session";
import { getLocale } from "@/lib/i18n/server";
import { requestTime } from "@/lib/clock";
import { getRestaurant } from "@/lib/queries";
import { loadStaffSnapshot } from "@/lib/staff-snapshot";

export const metadata: Metadata = { title: "Floor" };

export default async function FloorPage() {
  const { user, membership } = await requireStaff(["owner", "manager", "waiter"], "/floor");
  const [restaurant, locale, initial] = await Promise.all([
    getRestaurant(membership.restaurantId),
    getLocale(),
    loadStaffSnapshot(membership.restaurantId, requestTime()),
  ]);
  if (!restaurant) throw new Error("Restaurant not found");
  return (
    <FloorView
      locale={locale}
      arabicDigits={restaurant.arabicDigits}
      restaurantName={locale === "ar" ? restaurant.nameAr : restaurant.nameEn}
      role={membership.role}
      device={user.anonymous}
      initial={initial}
    />
  );
}
