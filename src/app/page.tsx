import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ProductArt } from "@/components/art/ProductArt";
import { Logo } from "@/components/brand/Logo";
import { LocaleSwitch } from "@/components/brand/LocaleSwitch";
import { LANDING_COPY } from "@/components/landing/copy";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { Marquee, Reveal } from "@/components/landing/Reveal";
import { OOZE } from "@/lib/db/seed-data";
import { getLocale } from "@/lib/i18n/server";
import { formatMoney } from "@/lib/money";
import { FONTS, PRESETS } from "@/lib/theme";

export const metadata: Metadata = {
  title: { absolute: "Sufra · QR menus and table ordering" },
  description: "Every table gets a QR code. Guests order from their phones in Arabic or English; the kitchen, the floor and the owner see it live.",
};

const HERO_ITEMS = ["The Ooze", "Crinkle Fries", "Hibiscus Cooler", "Hot Honey Smash"];
const SHOWCASE_NAMES: Record<string, [string, string, string]> = {
  smash: ["OOZE", "The Ooze", "Crinkle Fries"],
  espresso: ["Habba", "Flat white", "Date cake"],
  garden: ["Bostan", "Harvest bowl", "Mint lemonade"],
  neon: ["Midnight Slice", "Pepperoni", "Garlic knots"],
  corniche: ["Corniche Fish", "Grilled bass", "Shrimp tagine"],
  saffron: ["Zafaran", "Lamb fatta", "Molokhia"],
};

export default async function LandingPage() {
  const locale = await getLocale();
  const c = LANDING_COPY[locale];
  const money = (pounds: number) => formatMoney(pounds * 100, locale);
  const heroItems = HERO_ITEMS.map((name) => OOZE.items.find((item) => item.en === name)!).map((item) => ({
    name: locale === "ar" ? item.ar : item.en,
    price: money(item.price),
    art: item.art!,
    tint: item.tint ?? "#fff8e7",
  }));
  const honeyArt = OOZE.items.find((item) => item.en === "Hot Honey Smash")?.art ?? null;
  const [first, , , fourth] = HERO_ITEMS.map((name) => OOZE.items.find((item) => item.en === name)!.price);

  return (
    <div className="overflow-x-clip bg-paper">
      <header className="sticky top-0 z-40 border-b border-ink/5 bg-paper/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3.5 sm:px-8">
          <Link href="/" aria-label="Sufra">
            <Logo />
          </Link>
          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            <Link href="/demo" className="btn-ghost hidden px-3 py-2 text-sm sm:inline-flex">
              {c.navDemo}
            </Link>
            <Link href="/login" className="btn-ghost hidden px-3 py-2 text-sm sm:inline-flex">
              {c.navSignIn}
            </Link>
            <LocaleSwitch locale={locale} className="px-2 text-sm" />
            <Link href="/signup" className="btn-primary px-4 py-2 text-sm whitespace-nowrap">
              {c.navStart}
            </Link>
          </div>
        </nav>
      </header>

      <Reveal>
        {/* Hero */}
        <section className="relative">
          <div className="pointer-events-none absolute -top-40 end-[-10%] size-[42rem] rounded-full bg-saffron/35 blur-[140px]" aria-hidden />
          <div className="pointer-events-none absolute top-80 start-[-15%] size-[30rem] rounded-full bg-ember/15 blur-[140px]" aria-hidden />
          <div className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:pt-20">
            <div>
              <p data-reveal className="inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-cream">
                <span className="size-1.5 animate-pulse-soft rounded-full bg-saffron" />
                {c.eyebrow}
              </p>
              <h1 data-reveal className="font-display mt-6 text-[clamp(3rem,7vw,6.2rem)] leading-[0.92] font-extrabold tracking-[-0.035em] text-balance rtl:leading-[1.15] rtl:tracking-normal">
                {c.title}
              </h1>
              <p data-reveal className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft text-pretty">
                {c.lead}
              </p>
              <div data-reveal className="mt-9 flex flex-wrap gap-3">
                <Link href="/demo" className="btn-accent px-6 py-3.5 text-base">
                  {c.ctaDemo}
                  <Arrow />
                </Link>
                <Link href="/signup" className="btn-outline px-6 py-3.5 text-base">
                  {c.ctaStart}
                </Link>
              </div>
            </div>
            <div data-reveal className="min-w-0">
              <HeroDemo items={heroItems} copy={c.hero} totals={[money(first!), money(first! + fourth!)]} dir={locale === "ar" ? "rtl" : "ltr"} />
            </div>
          </div>
        </section>

        <Marquee items={c.marquee} />

        {/* Four screens */}
        <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <SectionHead title={c.screensTitle} lead={c.screensLead} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.screens.map((screen, index) => (
              <article key={screen.title} data-reveal className={clsx("group flex flex-col overflow-hidden rounded-[28px] ring-1 ring-ink/10", index === 1 ? "bg-night text-cream" : "bg-cream")}>
                <div className="flex h-52 items-center justify-center p-5">
                  <ScreenArt index={index} />
                </div>
                <div className="p-6 pt-2">
                  <p className={clsx("font-display text-xs font-bold", index === 1 ? "text-saffron" : "text-saffron-deep")}>0{index + 1}</p>
                  <h3 className="font-display mt-1 text-2xl font-extrabold">{screen.title}</h3>
                  <p className={clsx("mt-2 text-sm leading-relaxed", index === 1 ? "text-cream/70" : "text-ink-soft")}>{screen.body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Theming */}
        <section className="relative overflow-hidden bg-night py-24 text-cream">
          <div className="tex-grain pointer-events-none absolute inset-0 opacity-40" aria-hidden />
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <SectionHead title={c.themeTitle} lead={c.themeLead} tone="dark" />
            <div className="no-scrollbar -mx-5 mt-14 flex snap-x gap-5 overflow-x-auto px-5 pb-6 sm:-mx-8 sm:px-8 lg:grid lg:grid-cols-6 lg:overflow-visible">
              {PRESETS.map((preset, index) => {
                const font = FONTS[preset.theme.font];
                const [name, one, two] = SHOWCASE_NAMES[preset.key] ?? ["Sufra", "Dish", "Dish"];
                const radius = preset.theme.radius === "sharp" ? 4 : preset.theme.radius === "soft" ? 12 : 22;
                return (
                  <div
                    key={preset.key}
                    data-reveal
                    className={clsx("w-48 shrink-0 snap-center transition-transform duration-500 hover:-translate-y-3 lg:w-auto", index % 2 === 1 && "lg:mt-10")}
                  >
                    <div className="rounded-[30px] bg-black p-1.5 shadow-[0_40px_60px_-30px_rgb(0_0_0/0.8)]">
                      <div className={clsx("relative h-80 overflow-hidden rounded-[25px] p-3.5", `tex-${preset.theme.texture}`)} style={{ background: preset.theme.bg, color: preset.theme.ink }}>
                        <p className="relative mt-3 text-[1.45rem] leading-[0.95]" style={{ fontFamily: `${font.latin}, ${font.arabic}`, fontWeight: font.weight }}>
                          {name}
                        </p>
                        <div className="relative mt-3 flex gap-1">
                          <span className="h-4 w-11 rounded-full" style={{ background: preset.theme.accent }} />
                          <span className="h-4 w-9 rounded-full opacity-25" style={{ background: preset.theme.ink }} />
                        </div>
                        {[one, two].map((dish, dishIndex) => (
                          <div key={dish} className="relative mt-3 p-2.5" style={{ background: preset.theme.surface, borderRadius: radius }}>
                            <div className="h-14" style={{ background: dishIndex === 0 ? preset.theme.accent : preset.theme.muted, opacity: 0.22, borderRadius: radius * 0.7 }} />
                            <p className="mt-2 text-xs" style={{ fontFamily: `${font.latin}, ${font.arabic}`, fontWeight: font.weight }}>
                              {dish}
                            </p>
                          </div>
                        ))}
                        <span className="absolute inset-x-3 bottom-3 block py-2 text-center text-[0.6rem] font-bold" style={{ background: preset.theme.accent, color: preset.theme.accentInk, borderRadius: 999 }}>
                          {preset.name}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bilingual */}
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2">
          <SectionHead title={c.langTitle} lead={c.langLead} />
          <div data-reveal className="grid grid-cols-2 gap-4">
            {(
              [
                ["en", "ltr", "Hot Honey Smash", "Crispy patty, hot honey, pickled jalapeño.", "EGP 310"],
                ["ar", "rtl", "هوت هني سماش", "قطعة لحم مقرمشة، عسل حار، هالابينو مخلل.", "٣١٠ ج.م"],
              ] as const
            ).map(([lang, dir, name, desc, price], index) => (
              <div key={lang} lang={lang} dir={dir} className={clsx("rounded-[28px] p-5 ring-1 ring-ink/10", index === 0 ? "bg-cream" : "bg-saffron")}>
                <div className="flex aspect-square items-center justify-center rounded-2xl bg-[#e3261b] p-4">
                  {honeyArt && <ProductArt art={honeyArt} className="h-full w-full" />}
                </div>
                <p className="font-display mt-4 text-xl leading-tight font-extrabold">{name}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{desc}</p>
                <p className="font-display mt-3 text-lg font-bold">{price}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Final call */}
        <section className="px-5 pb-24 sm:px-8">
          <div data-reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-[40px] bg-saffron px-8 py-16 text-center sm:px-16 sm:py-24">
            <div className="tex-dots pointer-events-none absolute inset-0 text-ink" aria-hidden />
            <h2 className="font-display relative mx-auto max-w-3xl text-[clamp(2.4rem,5.5vw,4.6rem)] leading-[0.95] font-extrabold tracking-tight text-balance rtl:leading-[1.2]">{c.finalTitle}</h2>
            <p className="relative mx-auto mt-5 max-w-xl text-lg text-ink/75">{c.finalLead}</p>
            <div className="relative mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/demo" className="btn-primary px-7 py-4 text-base">
                {c.ctaDemo}
                <Arrow />
              </Link>
              <Link href="/signup" className="btn rounded-full bg-cream/70 px-7 py-4 text-base text-ink hover:bg-cream">
                {c.ctaStart}
              </Link>
            </div>
          </div>
        </section>
      </Reveal>

      <footer className="border-t border-ink/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-stone sm:px-8">
          <Logo />
          <p>{c.footer}</p>
        </div>
      </footer>
    </div>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SectionHead = ({ title, lead, tone = "light" }: { title: string; lead: string; tone?: "light" | "dark" }) => (
  <div data-reveal className="max-w-2xl">
    <h2 className="font-display text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.98] font-extrabold tracking-tight text-balance rtl:leading-[1.2] rtl:tracking-normal">{title}</h2>
    <p className={clsx("mt-4 text-lg leading-relaxed text-pretty", tone === "dark" ? "text-cream/70" : "text-ink-soft")}>{lead}</p>
  </div>
);

/** Small drawings of each screen, made of plain shapes. */
const ScreenArt = ({ index }: { index: number }) => {
  if (index === 0)
    return (
      <div className="h-44 w-24 rotate-[-4deg] rounded-[22px] bg-ink p-1.5 shadow-xl transition-transform duration-500 group-hover:rotate-0">
        <div className="h-full rounded-[17px] bg-[#ffc21a] p-2">
          <div className="h-3 w-10 rounded-full bg-[#2b1407]" />
          <div className="mt-2 grid grid-cols-2 gap-1">
            {[0, 1, 2, 3].map((cell) => (
              <span key={cell} className="aspect-square rounded-md bg-[#fff8e7]" />
            ))}
          </div>
          <div className="mt-3 h-4 rounded-full bg-[#e3261b]" />
        </div>
      </div>
    );
  if (index === 1)
    return (
      <div className="grid w-full grid-cols-3 gap-1.5">
        {["bg-saffron", "bg-sand", "bg-olive"].map((head, column) => (
          <div key={head} className="space-y-1.5 rounded-xl bg-white/[0.06] p-1.5">
            {Array.from({ length: 3 - column }, (_, row) => (
              <div key={row} className="overflow-hidden rounded-lg bg-cream transition-transform duration-500 group-hover:-translate-y-1" style={{ transitionDelay: `${row * 60}ms` }}>
                <div className={clsx("h-2.5", head)} />
                <div className="space-y-1 p-1.5">
                  <div className="h-1 w-3/4 rounded bg-ink/30" />
                  <div className="h-1 w-1/2 rounded bg-ink/15" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  if (index === 2)
    return (
      <div className="grid grid-cols-3 gap-2">
        {["bg-ember text-cream", "bg-saffron", "bg-olive text-cream", "bg-sand", "bg-paper ring-1 ring-line", "bg-sand"].map((tone, cell) => (
          <span key={cell} className={clsx("font-display flex size-14 items-start rounded-2xl p-2 text-sm font-extrabold transition-transform duration-500 group-hover:scale-105", tone)}>
            {cell + 1}
          </span>
        ))}
      </div>
    );
  return (
    <div className="flex h-36 w-full items-end gap-1.5 rounded-2xl bg-paper p-3 ring-1 ring-line">
      {[38, 52, 30, 64, 48, 80, 92, 58].map((height, bar) => (
        <span key={bar} className="flex-1 rounded-t-[4px] bg-saffron-deep transition-[height] duration-700 group-hover:h-[var(--h2)]" style={{ height: `${height}%`, ["--h2" as string]: `${Math.min(100, height + 12)}%` }} />
      ))}
    </div>
  );
};
