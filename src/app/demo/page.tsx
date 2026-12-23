import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LocaleSwitch } from "@/components/brand/LocaleSwitch";
import { demoLogin } from "@/lib/auth/actions";
import { getLocale } from "@/lib/i18n/server";
import { getDemoTables } from "@/lib/queries";
import { qrSvg, requestOrigin, tableUrl } from "@/lib/qr";

export const metadata: Metadata = { title: "Live demo" };

const copy = {
  en: {
    eyebrow: "Live demo",
    title: "One restaurant, four screens.",
    lead: "OOZE is a demo smash-burger spot running on Sufra. Order from a table on one screen and watch it land in the kitchen on another, live.",
    tip: "Best way to try it: open the guest menu and the kitchen side by side, then place an order.",
    guestTitle: "Guest",
    guestBody: "Scan a table's code with your phone, or open it here. No app, no account.",
    openTable: "Open table {label}",
    kitchenTitle: "Kitchen",
    kitchenBody: "A tablet screen for the line. New orders chime, timers turn red when food is late.",
    floorTitle: "Floor",
    floorBody: "For waiters: which tables have food ready, who's calling, who wants the bill.",
    ownerTitle: "Owner",
    ownerBody: "Sales, best sellers, busy hours. Edit the menu, print QR codes, restyle the guest menu.",
    enter: "Enter",
    secondTitle: "Same platform, different restaurant",
    secondBody: "Habba is a café with its own look: dark, serif, list layout, Arabic first. Every restaurant styles its own menu.",
    openHabba: "Open Habba's menu",
    note: "All restaurants, menus, people and numbers here are fictional sample data.",
  },
  ar: {
    eyebrow: "تجربة مباشرة",
    title: "مطعم واحد، أربع شاشات.",
    lead: "أووز مطعم برجر تجريبي شغال على سفرة. اطلب من ترابيزة على شاشة، وشوف الطلب يوصل المطبخ على شاشة تانية في نفس اللحظة.",
    tip: "أحسن طريقة للتجربة: افتح منيو الضيف وشاشة المطبخ جنب بعض، وبعدين اطلب.",
    guestTitle: "الضيف",
    guestBody: "امسح كود الترابيزة بموبايلك أو افتحه من هنا. من غير تطبيق ولا حساب.",
    openTable: "افتح ترابيزة {label}",
    kitchenTitle: "المطبخ",
    kitchenBody: "شاشة تابلت للمطبخ. الطلبات الجديدة بترن، والتايمر بيحمر لو الأكل اتأخر.",
    floorTitle: "الصالة",
    floorBody: "للويترز: أنهي ترابيزة أكلها جاهز، مين بينادي، ومين عايز الحساب.",
    ownerTitle: "صاحب المطعم",
    ownerBody: "المبيعات، الأكثر طلباً، ساعات الزحمة. عدّل المنيو، اطبع الأكواد، وغيّر شكل منيو الضيوف.",
    enter: "ادخل",
    secondTitle: "نفس المنصة، مطعم مختلف",
    secondBody: "حبّة كافيه ليه شكله الخاص: غامق، خط سيريف، قائمة، والعربي الأول. كل مطعم بيصمم المنيو بتاعه.",
    openHabba: "افتح منيو حبّة",
    note: "كل المطاعم والمنيوهات والأشخاص والأرقام هنا بيانات تجريبية.",
  },
};

export default async function DemoPage() {
  const locale = await getLocale();
  const c = copy[locale];
  const [oozeTables, habbaTables, origin] = await Promise.all([getDemoTables("ooze"), getDemoTables("habba"), requestOrigin()]);
  const tables = oozeTables.slice(0, 4);
  const codes = await Promise.all(tables.map(async (table) => ({ table, svg: await qrSvg(tableUrl(origin, table.token)) })));
  const habbaTable = habbaTables[0];

  const roleCard = (role: "kitchen" | "waiter" | "owner", title: string, body: string, tone: string, icon: React.ReactNode) => (
    <form action={demoLogin} className={`group flex flex-col rounded-[1.75rem] p-6 ${tone}`}>
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="restaurant" value="ooze" />
      <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10">{icon}</span>
      <h2 className="font-display mt-6 text-3xl font-extrabold">{title}</h2>
      <p className="mt-2 flex-1 text-sm leading-relaxed opacity-75">{body}</p>
      <button type="submit" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-current/10 px-4 py-2 text-sm font-semibold ring-1 ring-current/25 transition-all group-hover:gap-3">
        {c.enter}
        <svg viewBox="0 0 16 16" className="size-4 rtl:rotate-180" aria-hidden>
          <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </form>
  );

  return (
    <div className="min-h-dvh bg-paper">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" aria-label="Sufra home">
          <Logo />
        </Link>
        <LocaleSwitch locale={locale} />
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20">
        <section className="pt-8 pb-12">
          <p className="text-sm font-semibold text-saffron-deep">{c.eyebrow}</p>
          <h1 className="font-display mt-3 max-w-3xl text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-extrabold tracking-tight">{c.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">{c.lead}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-sand px-4 py-2 text-sm">
            <span className="size-2 animate-pulse-soft rounded-full bg-ember" />
            {c.tip}
          </p>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="tex-dots relative overflow-hidden rounded-[1.75rem] bg-[#ffc21a] p-6 text-[#2b1407]">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#2b1407]/10">
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                <rect x="6" y="2.5" width="12" height="19" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M10.5 18.5h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <h2 className="font-display mt-6 text-3xl font-extrabold">{c.guestTitle}</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed opacity-80">{c.guestBody}</p>
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {codes.map(({ table, svg }) => (
                <li key={table.id}>
                  <Link
                    href={`/t/${table.token}`}
                    target="_blank"
                    className="flex flex-col items-center rounded-2xl bg-[#fff8e7] p-3 shadow-[0_2px_0_#2b1407] transition-transform hover:-translate-y-1"
                  >
                    <span className="block size-full [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
                    <span className="mt-2 text-xs font-bold">{c.openTable.replace("{label}", table.label)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4">
            {roleCard(
              "kitchen",
              c.kitchenTitle,
              c.kitchenBody,
              "bg-night text-cream",
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                <path d="M4 10h16v3a8 8 0 01-16 0zM8 6c0-1 1-1 1-2M12 6c0-1 1-1 1-2M16 6c0-1 1-1 1-2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>,
            )}
            {roleCard(
              "waiter",
              c.floorTitle,
              c.floorBody,
              "bg-olive text-cream",
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                <path d="M12 4a2 2 0 012 2v.3A7 7 0 0119 13H5a7 7 0 015-6.7V6a2 2 0 012-2zM3 17h18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>,
            )}
          </div>
        </section>

        <section className="mt-4 grid gap-4 md:grid-cols-2">
          {roleCard(
            "owner",
            c.ownerTitle,
            c.ownerBody,
            "bg-cream text-ink ring-1 ring-line",
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>,
          )}
          {habbaTable && (
            <div className="tex-grain flex flex-col rounded-[1.75rem] bg-[#1d1512] p-6 text-[#f3e9dc]">
              <p className="font-['Fraunces_Variable'] text-4xl italic">حبّة · Habba</p>
              <h2 className="font-display mt-5 text-2xl font-bold">{c.secondTitle}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed opacity-75">{c.secondBody}</p>
              <Link href={`/t/${habbaTable.token}`} target="_blank" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[#c9a46a] px-4 py-2 text-sm font-semibold text-[#1d1512]">
                {c.openHabba}
              </Link>
            </div>
          )}
        </section>

        <p className="mt-10 text-center text-xs text-stone">{c.note}</p>
      </main>
    </div>
  );
}
