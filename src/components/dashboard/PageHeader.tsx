import type { ReactNode } from "react";

export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) => (
  <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] leading-tight font-extrabold tracking-tight">{title}</h1>
      {subtitle && <div className="mt-1 text-sm text-stone">{subtitle}</div>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </header>
);
