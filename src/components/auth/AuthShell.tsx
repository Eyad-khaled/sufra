import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LocaleSwitch } from "@/components/brand/LocaleSwitch";
import type { Translate } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/money";

/** Split screen: the form on paper, the product story on ink. */
export const AuthShell = ({ locale, t, children }: { locale: Locale; t: Translate; children: ReactNode }) => (
  <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
    <div className="flex flex-col px-6 py-6 sm:px-12">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Sufra">
          <Logo />
        </Link>
        <LocaleSwitch locale={locale} className="text-sm" />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</main>
    </div>

    <aside className="relative hidden overflow-hidden bg-night text-cream lg:flex lg:flex-col lg:justify-between lg:p-14">
      <div className="tex-dots pointer-events-none absolute inset-0 text-cream" aria-hidden />
      <div className="pointer-events-none absolute -top-32 -end-24 size-[30rem] rounded-full bg-saffron/30 blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-40 -start-20 size-[26rem] rounded-full bg-ember/25 blur-[120px]" aria-hidden />

      <h2 className="font-display relative max-w-lg text-[clamp(2.2rem,3.4vw,3.4rem)] leading-[1.02] font-extrabold tracking-tight">{t("auth.sideTitle")}</h2>

      <div className="relative my-10 flex items-end gap-5" aria-hidden>
        <div className="w-44 -rotate-6 rounded-[2rem] bg-[#ffc21a] p-3 text-[#2b1407] shadow-2xl">
          <p className="font-display text-xl leading-none font-extrabold">OOZE</p>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {["#e3261b", "#fff8e7", "#fff8e7", "#2b1407"].map((color, index) => (
              <span key={index} className="aspect-square rounded-xl" style={{ background: color, opacity: index === 3 ? 0.85 : 1 }} />
            ))}
          </div>
          <span className="mt-3 block rounded-full bg-[#e3261b] py-1.5 text-center text-[0.6rem] font-bold text-[#fff8e7]">2 items · EGP 480</span>
        </div>
        <div className="w-52 rotate-3 rounded-2xl bg-cream p-3 text-ink shadow-2xl">
          <div className="flex items-center justify-between rounded-lg bg-saffron px-2.5 py-1.5">
            <span className="font-display text-sm font-extrabold">Table 4</span>
            <span className="text-[0.6rem] font-bold">2 min</span>
          </div>
          <p className="mt-2 text-xs font-semibold">1× The Ooze</p>
          <p className="text-[0.6rem] text-stone">Extra smashed patty</p>
          <p className="mt-1 text-xs font-semibold">2× Crinkle Fries</p>
          <span className="mt-3 block rounded-full bg-ink py-1.5 text-center text-[0.6rem] font-bold text-cream">Start</span>
        </div>
      </div>

      <ul className="relative grid grid-cols-2 gap-x-6 gap-y-4 text-sm text-cream/80">
        {(["auth.sideGuest", "auth.sideKitchen", "auth.sideFloor", "auth.sideOwner"] as const).map((key, index) => (
          <li key={key} className="flex items-start gap-3">
            <span className="font-display flex size-7 shrink-0 items-center justify-center rounded-full bg-saffron text-xs font-extrabold text-ink">{index + 1}</span>
            {t(key)}
          </li>
        ))}
      </ul>
    </aside>
  </div>
);
