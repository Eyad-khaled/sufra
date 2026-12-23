import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { InviteActions, InviteForm, RemoveMemberButton } from "@/components/dashboard/StaffControls";
import { requireStaff } from "@/lib/auth/session";
import { requestTime } from "@/lib/clock";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/messages";
import { qrSvg, requestOrigin } from "@/lib/qr";
import { getRestaurant } from "@/lib/queries";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Staff" };

const DAY = 86_400_000;
const roleKey = (role: string) => `staff.role.${role}` as MessageKey;

export default async function StaffPage() {
  const { user, membership } = await requireStaff(["owner", "manager"], "/app/staff");
  const restaurant = await getRestaurant(membership.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");
  const { t, num } = makeI18n(await getLocale(), restaurant.arabicDigits);
  const db = await supabaseServer();
  const origin = await requestOrigin();
  const now = requestTime();

  const [{ data: members, error: membersError }, { data: inviteRows, error: invitesError }] = await Promise.all([
    db.rpc("staff_members", { p_restaurant: restaurant.id }),
    db
      .from("staff_invites")
      .select("code, role, label, expires_at")
      .eq("restaurant_id", restaurant.id)
      .gt("expires_at", now)
      .order("created_at", { ascending: false }),
  ]);
  if (membersError) throw membersError;
  if (invitesError) throw invitesError;

  const invites = await Promise.all(
    inviteRows.map(async (invite) => {
      const url = `${origin}/join/${invite.code}`;
      return { ...invite, url, svg: await qrSvg(url, "#17120e", "#ffffff") };
    }),
  );
  const isOwner = membership.role === "owner";

  return (
    <>
      <PageHeader title={t("staff.title")} subtitle={t("staff.subtitle")} />

      <section className="rounded-3xl bg-cream p-5 ring-1 ring-line sm:p-6">
        <h2 className="font-display text-lg font-bold">{t("staff.inviteTitle")}</h2>
        <p className="mt-1 max-w-2xl text-sm text-stone">{t("staff.inviteHint")}</p>
        {restaurant.isDemo ? (
          <p className="mt-4 rounded-2xl bg-saffron/15 px-4 py-3 text-sm">{t("staff.demoNote")}</p>
        ) : (
          <InviteForm canInviteManagers={isOwner} />
        )}
      </section>

      {invites.length > 0 && (
        <section className="mt-8">
          <h2 className="label">{t("staff.pending")}</h2>
          <p className="-mt-1 mb-3 text-sm text-stone">{t("staff.pendingHint")}</p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
            {invites.map((invite) => {
              const days = Math.round((invite.expires_at - now) / DAY);
              return (
                <li key={invite.code} className="rounded-3xl bg-cream p-4 ring-1 ring-line">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-semibold">{invite.label || t(roleKey(invite.role))}</p>
                    <span className="shrink-0 rounded-full bg-sand px-2.5 py-0.5 text-xs font-semibold">{t(roleKey(invite.role))}</span>
                  </div>
                  <div className="mx-auto mt-3 w-full max-w-[11rem] rounded-2xl bg-white p-3 ring-1 ring-line">
                    <div className="aspect-square [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: invite.svg }} />
                  </div>
                  <p className="mt-3 text-xs text-stone">{days >= 1 ? t("staff.expires", { n: num(days) }) : t("staff.expiresToday")}</p>
                  <InviteActions code={invite.code} url={invite.url} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="label mb-3">{t("staff.members")}</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-cream ring-1 ring-line">
          {members.map((member) => {
            const name = member.name || member.email || t("staff.unnamed");
            const isYou = member.user_id === user.id;
            const removable = !restaurant.isDemo && !isYou && member.role !== "owner" && (isOwner || member.role !== "manager");
            return (
              <li key={member.user_id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand font-display font-bold">
                  {Array.from(name)[0]?.toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {name}
                    {isYou && <span className="ms-2 text-xs font-normal text-stone">· {t("staff.you")}</span>}
                  </p>
                  <p className="truncate text-xs text-stone">{member.anonymous ? t("staff.device") : member.email}</p>
                </div>
                <span className="shrink-0 rounded-full bg-sand px-2.5 py-0.5 text-xs font-semibold">{t(roleKey(member.role))}</span>
                {removable && <RemoveMemberButton userId={member.user_id} name={name} />}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
