import { PendingApproval } from "@/components/dashboard/PendingApproval";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { requireStaff } from "@/lib/auth/session";
import { I18nProvider } from "@/lib/i18n/client";
import { getLocale } from "@/lib/i18n/server";
import { getRestaurant, getTables } from "@/lib/queries";

export default async function DashboardLayout({ children }: LayoutProps<"/app">) {
  const { user, membership, memberships } = await requireStaff(["owner", "manager"], "/app");
  const [restaurant, tables] = await Promise.all([getRestaurant(membership.restaurantId), getTables(membership.restaurantId)]);
  if (!restaurant) throw new Error("Restaurant not found");
  const locale = await getLocale();
  const firstTable = tables[0];

  return (
    <I18nProvider locale={locale} arabicDigits={restaurant.arabicDigits}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] print:block">
        <Sidebar
          userName={user.name}
          restaurantId={restaurant.id}
          memberships={memberships}
          guestMenuHref={firstTable ? `/t/${firstTable.token}` : null}
          isDemo={restaurant.isDemo}
        />
        <div className="min-w-0 px-4 py-6 sm:px-8 lg:py-8 print:p-0">
          {!restaurant.live && <PendingApproval locale={locale} />}
          {children}
        </div>
      </div>
    </I18nProvider>
  );
}
