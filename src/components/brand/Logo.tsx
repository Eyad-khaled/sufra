import clsx from "clsx";

/** A round sufra tray seen from above, with three dishes on it. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden>
    <circle cx="20" cy="20" r="18" fill="currentColor" />
    <circle cx="20" cy="20" r="14.5" fill="none" stroke="var(--logo-ring, #f2a516)" strokeWidth="1.6" strokeDasharray="2 2.6" />
    <circle cx="14.5" cy="16" r="4" fill="var(--logo-ring, #f2a516)" />
    <circle cx="25.5" cy="15" r="3" fill="var(--logo-dish, #fffaf2)" />
    <circle cx="21" cy="26" r="4.6" fill="var(--logo-dish, #fffaf2)" />
  </svg>
);

export const Logo = ({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) => (
  <span className={clsx("inline-flex items-center gap-2", tone === "light" ? "text-cream" : "text-ink", className)}>
    <LogoMark className="size-8" />
    <span className="font-display text-xl font-extrabold tracking-tight">
      sufra<span className="ms-1.5 font-arabic-display text-base font-bold opacity-60">سفرة</span>
    </span>
  </span>
);
