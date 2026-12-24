import type { Metadata } from "next";
import { GuestApp } from "@/components/guest/GuestApp";
import { guestSessionId } from "@/lib/guest";
import { getLocale } from "@/lib/i18n/server";
import { translator } from "@/lib/i18n/messages";
import { getGuestSnapshot, getMenu, getRestaurant, getTableByToken } from "@/lib/queries";

export async function generateMetadata(props: PageProps<"/t/[token]">): Promise<Metadata> {
  const { token } = await props.params;
  const table = await getTableByToken(token);
  const restaurant = table ? await getRestaurant(table.restaurantId) : null;
  return {
    title: restaurant ? `${restaurant.nameEn} · ${restaurant.nameAr}` : "Sufra",
    robots: { index: false },
  };
}

export default async function GuestMenuPage(props: PageProps<"/t/[token]">) {
  const { token } = await props.params;
  const table = await getTableByToken(token);
  const restaurant = table ? await getRestaurant(table.restaurantId) : null;

  if (!table || !restaurant) {
    const locale = await getLocale();
    const t = translator(locale);
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-paper px-8 text-center">
        <p className="font-display text-6xl">404</p>
        <h1 className="font-display mt-4 text-2xl">{t("guest.badTable")}</h1>
        <p className="mt-2 text-stone">{t("guest.badTableHint")}</p>
      </main>
    );
  }

  const [menu, snapshot, locale] = await Promise.all([
    getMenu(restaurant.id),
    getGuestSnapshot(table.token, await guestSessionId()),
    getLocale(restaurant.defaultLocale),
  ]);
  const session = snapshot?.session;

  return (
    <GuestApp
      restaurant={restaurant}
      menu={menu}
      table={{ label: table.label, token: table.token }}
      locale={locale}
      savedIdentity={session?.name && session.phone ? { name: session.name, phone: session.phone } : null}
      snapshot={{
        orders: snapshot?.orders ?? [],
        requests: snapshot?.requests ?? [],
        soldOut: snapshot?.soldOut ?? menu.items.filter((item) => !item.available).map((item) => item.id),
        canReview: snapshot?.canReview ?? false,
        review: snapshot?.review ?? null,
      }}
    />
  );
}
