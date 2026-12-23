"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Fades and lifts every `[data-reveal]` child into place as it scrolls into view. */
export const Reveal = ({ children, className }: { children: ReactNode; className?: string }) => {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const targets = gsap.utils.toArray<HTMLElement>("[data-reveal]", root.current);
        gsap.set(targets, { autoAlpha: 0, y: 48 });
        ScrollTrigger.batch(targets, {
          start: "top 88%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.09, overwrite: true }),
        });
      });
      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
};

/** Endless strip of phrases; CSS only, paused for reduced motion. */
export const Marquee = ({ items }: { items: string[] }) => (
  <div className="relative overflow-hidden border-y border-ink/10 bg-ink py-5 text-cream" aria-label={items.join(" · ")}>
    <div className="flex w-max animate-marquee gap-10 pe-10 motion-reduce:animate-none rtl:animate-marquee-rtl" aria-hidden>
      {[...items, ...items].map((item, index) => (
        <span key={index} className="font-display flex items-center gap-10 text-2xl font-bold whitespace-nowrap">
          {item}
          <span className="size-2.5 rotate-45 bg-saffron" />
        </span>
      ))}
    </div>
  </div>
);
