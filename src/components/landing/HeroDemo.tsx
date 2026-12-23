"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ProductArt } from "@/components/art/ProductArt";
import type { ArtSpec } from "@/lib/art/types";
import type { LandingCopy } from "./copy";

gsap.registerPlugin(useGSAP);

const STAGE = 560;

type HeroItem = { name: string; price: string; art: ArtSpec; tint: string };

/**
 * The product in one loop: a guest taps two items and sends the order, the
 * ticket lands on the kitchen board, moves down the line, and the guest's
 * tracker follows along.
 */
export const HeroDemo = ({
  items,
  copy,
  totals,
  dir,
}: {
  items: HeroItem[];
  copy: LandingCopy["hero"];
  totals: [string, string];
  dir: "ltr" | "rtl";
}) => {
  const frame = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  // The stage is drawn at 560px and scaled down to fit narrow screens.
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? STAGE;
      setScale(Math.min(1, Math.round((width / STAGE) * 100) / 100));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const text = (selector: string, value: string) => () => {
        const element = root.current?.querySelector(selector);
        if (element) element.textContent = value;
      };
      const tiles = q("[data-tile]");
      const finger = q("[data-finger]")[0]!;
      const dot = q("[data-dot]")[0]!;
      const bar = q("[data-bar]")[0]!;
      const ticket = q("[data-ticket]")[0]!;
      const fill = q("[data-fill]")[0]!;
      const chime = q("[data-chime]")[0]!;
      const columns = q("[data-col]");
      const steps = q("[data-step]");

      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduce) {
        gsap.set(bar, { autoAlpha: 1, y: 0 });
        gsap.set(ticket, { autoAlpha: 1 });
        return;
      }

      // An element's box in stage pixels, whatever the stage is scaled to.
      const box = (element: Element) => {
        const rect = element.getBoundingClientRect();
        const origin = root.current!.getBoundingClientRect();
        return {
          x: (rect.left - origin.left) / scale,
          y: (rect.top - origin.top) / scale,
          width: rect.width / scale,
          height: rect.height / scale,
        };
      };

      // Where the ticket sits in each kitchen column, relative to the first.
      const columnX = (index: number) =>
        box(columns[index]!).x - box(columns[0]!).x;

      const tap = (tile: Element) => {
        const { x, y, width, height } = box(tile);
        return { x: x + width * 0.55, y: y + height * 0.5 };
      };

      const flyToBar = (tile: Element) => {
        const from = tap(tile);
        const target = box(bar);
        return gsap
          .timeline()
          .set(dot, { x: from.x - 6, y: from.y - 6, autoAlpha: 1, scale: 1 })
          .to(dot, {
            x: target.x + 24,
            y: target.y + 14,
            scale: 0.6,
            duration: 0.55,
            ease: "power2.in",
          })
          .set(dot, { autoAlpha: 0 });
      };

      const loop = gsap.timeline({
        repeat: -1,
        repeatDelay: 0.6,
        defaults: { ease: "power3.out" },
      });
      loop
        .call(text("[data-count]", ""))
        .call(text("[data-bar-label]", copy.view))
        .set(bar, { autoAlpha: 0, y: 24 })
        .set(ticket, { autoAlpha: 0, x: 0, y: -30, scale: 0.9 })
        .set(fill, { scaleX: 0 })
        .set(steps, { opacity: 0.35 })
        .set(q("[data-tracker]"), { autoAlpha: 0, y: 10 })
        .set(finger, {
          autoAlpha: 0,
          x: tap(tiles[0]!).x,
          y: tap(tiles[0]!).y + 40,
        })
        // Tap the first item.
        .to(
          finger,
          { autoAlpha: 1, y: tap(tiles[0]!).y, duration: 0.6 },
          "+=0.4",
        )
        .to(finger, { scale: 0.8, duration: 0.12, yoyo: true, repeat: 1 })
        .to(
          tiles[0]!,
          { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1 },
          "<",
        )
        .add(flyToBar(tiles[0]!), "<0.1")
        .to(bar, { autoAlpha: 1, y: 0, duration: 0.45 }, "-=0.2")
        .call(text("[data-count]", `1 ${copy.items}`))
        .call(text("[data-total]", totals[0]))
        // Tap the second item.
        .to(
          finger,
          {
            x: tap(tiles[3]!).x,
            y: tap(tiles[3]!).y,
            duration: 0.55,
            ease: "power2.inOut",
          },
          "+=0.3",
        )
        .to(finger, { scale: 0.8, duration: 0.12, yoyo: true, repeat: 1 })
        .to(
          tiles[3]!,
          { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1 },
          "<",
        )
        .add(flyToBar(tiles[3]!), "<0.1")
        .call(text("[data-count]", `2 ${copy.items}`), [], "+=0.45")
        .call(text("[data-total]", totals[1]))
        .to(bar, { scale: 1.04, duration: 0.15, yoyo: true, repeat: 1 }, "<")
        // Send it.
        .to(
          finger,
          {
            x: () => box(bar).x + bar.offsetWidth * 0.7,
            y: () => box(bar).y + 20,
            duration: 0.5,
            ease: "power2.inOut",
          },
          "+=0.35",
        )
        .to(finger, { scale: 0.8, duration: 0.12, yoyo: true, repeat: 1 })
        .call(text("[data-bar-label]", copy.sent))
        .to(bar, { backgroundColor: "#2f6b2a", duration: 0.25 }, "<")
        .to(finger, { autoAlpha: 0, duration: 0.3 })
        // The ticket lands in the kitchen.
        .to(
          ticket,
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.5,
            ease: "back.out(1.6)",
          },
          "-=0.1",
        )
        .fromTo(
          chime,
          { scale: 0.6, autoAlpha: 0.9 },
          { scale: 2.4, autoAlpha: 0, duration: 0.8, ease: "power2.out" },
          "<",
        )
        .to(q("[data-tracker]"), { autoAlpha: 1, y: 0, duration: 0.4 }, "<")
        .to(
          bar,
          { autoAlpha: 0, y: 24, duration: 0.3, backgroundColor: "#e3261b" },
          "<0.2",
        )
        .to(steps[0]!, { opacity: 1, duration: 0.2 }, "<")
        .to(fill, { scaleX: 0.18, duration: 0.4 }, "<")
        // Down the line.
        .to(
          ticket,
          { x: () => columnX(1), duration: 0.7, ease: "power2.inOut" },
          "+=0.9",
        )
        .to(
          q("[data-ticket-head]"),
          { backgroundColor: "#ece3d4", duration: 0.3 },
          "<",
        )
        .to(steps[1]!, { opacity: 1, duration: 0.2 }, "<0.3")
        .to(fill, { scaleX: 0.55, duration: 0.6 }, "<")
        .to(
          ticket,
          { x: () => columnX(2), duration: 0.7, ease: "power2.inOut" },
          "+=1.1",
        )
        .to(
          q("[data-ticket-head]"),
          { backgroundColor: "#4d6b2f", color: "#fffaf2", duration: 0.3 },
          "<",
        )
        .to(steps[2]!, { opacity: 1, duration: 0.2 }, "<0.3")
        .to(fill, { scaleX: 1, duration: 0.6 }, "<")
        .to({}, { duration: 1.6 })
        .to([ticket, q("[data-tracker]")], { autoAlpha: 0, duration: 0.4 })
        .set(q("[data-ticket-head]"), {
          backgroundColor: "#f2a516",
          color: "#17120e",
        });

      // Gentle idle float on the two devices.
      gsap.to(q("[data-float]"), {
        y: -8,
        duration: 3,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        stagger: 0.8,
      });
    },
    { scope: root, dependencies: [scale], revertOnUpdate: true },
  );

  return (
    <div
      ref={frame}
      dir="ltr"
      className="mx-auto w-full max-w-[560px]"
      style={{ height: STAGE * scale }}
      aria-hidden
    >
      <div
        ref={root}
        dir="ltr"
        className="relative h-[560px] w-[560px] origin-top-left select-none"
        style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}
      >
        {/* Guest phone */}
        <div
          data-float
          className="absolute start-0 top-0 h-[520px] w-[262px] rounded-[44px] bg-night p-2.5 shadow-[0_50px_90px_-40px_rgb(23_18_14/0.75)]"
        >
          <div
            dir={dir}
            className="relative h-full overflow-hidden rounded-[36px] bg-[#ffc21a] text-[#2b1407]"
          >
            <div className="tex-dots absolute inset-0 text-[#2b1407]" />
            <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-night" />
            <div className="relative px-4 pt-10">
              <p className="text-[0.6rem] font-bold opacity-70">{copy.table}</p>
              <p className="font-display text-[1.9rem] leading-[0.9] font-extrabold tracking-tight">
                OOZE
                <br />
                Smash
              </p>
              <div className="mt-3 flex gap-1.5">
                {["#e3261b", "#fff8e7", "#fff8e7"].map((color, index) => (
                  <span
                    key={index}
                    className="h-5 rounded-full px-2.5"
                    style={{ background: color, width: index === 0 ? 56 : 44 }}
                  />
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {items.map((item) => (
                  <div
                    key={item.name}
                    data-tile
                    className="overflow-hidden rounded-[18px] bg-[#fff8e7]"
                  >
                    <div
                      className="aspect-[5/4] p-1.5"
                      style={{ background: item.tint }}
                    >
                      <ProductArt art={item.art} className="h-full w-full" />
                    </div>
                    <div className="px-2 py-1.5">
                      <p className="font-display truncate text-[0.66rem] font-extrabold">
                        {item.name}
                      </p>
                      <p className="text-[0.6rem] font-semibold opacity-70">
                        {item.price}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div
              data-bar
              className="invisible absolute inset-x-3 bottom-4 flex items-center justify-between rounded-full bg-[#e3261b] px-4 py-3 text-[#fff8e7] shadow-lg"
            >
              <span className="text-[0.7rem] font-bold" data-bar-label>
                {copy.view}
              </span>
              <span className="text-[0.62rem] font-semibold opacity-90">
                <span data-count /> · <span data-total>{totals[0]}</span>
              </span>
            </div>
            <div
              data-tracker
              className="invisible absolute inset-x-3 bottom-4 rounded-2xl bg-[#fff8e7] p-3 shadow-lg"
            >
              <div className="h-1.5 overflow-hidden rounded-full bg-[#2b1407]/10">
                <div
                  data-fill
                  className="h-full origin-left rounded-full bg-[#e3261b] rtl:origin-right"
                />
              </div>
              <div className="mt-2 flex justify-between text-[0.55rem] font-bold">
                {copy.tracker.map((step) => (
                  <span key={step} data-step>
                    {step}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Kitchen board */}
        <div
          data-float
          className="absolute end-0 top-[150px] w-[320px] rounded-[26px] bg-night p-3 text-cream shadow-[0_50px_90px_-40px_rgb(23_18_14/0.8)]"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="font-display text-sm font-bold">
              {copy.kitchen}
            </span>
            <span className="relative flex items-center gap-1.5 text-[0.6rem] font-semibold text-cream/70">
              <span className="relative size-2 rounded-full bg-emerald-400">
                <span
                  data-chime
                  className="absolute inset-0 rounded-full bg-saffron opacity-0"
                />
              </span>
              {copy.live}
            </span>
          </div>
          <div className="relative grid grid-cols-3 gap-2">
            {[copy.new, copy.cooking, copy.ready].map((title) => (
              <div
                key={title}
                data-col
                className="h-[210px] rounded-2xl bg-white/[0.06] p-1.5"
              >
                <p className="px-1 pb-1.5 text-[0.58rem] font-bold tracking-wide text-cream/60 uppercase">
                  {title}
                </p>
              </div>
            ))}
            <div
              data-ticket
              className="invisible absolute start-1.5 top-7 w-[calc((100%-1rem)/3-0.75rem)] overflow-hidden rounded-xl bg-cream text-ink shadow-xl"
            >
              <div
                data-ticket-head
                className="flex items-center justify-between bg-saffron px-2 py-1.5"
              >
                <span className="font-display text-[0.7rem] font-extrabold">
                  T4
                </span>
                <span className="text-[0.5rem] font-bold">#31</span>
              </div>
              <div className="space-y-1 px-2 py-1.5 text-[0.52rem] leading-tight font-semibold">
                <p>1× {items[0]?.name}</p>
                <p>1× {items[3]?.name}</p>
              </div>
            </div>
          </div>
        </div>

        <div
          data-finger
          className="pointer-events-none invisible absolute start-0 top-0 z-10 -ms-4 -mt-4 size-8 rounded-full border-2 border-white/90 bg-white/40 shadow-[0_0_0_6px_rgb(255_255_255/0.25)] backdrop-blur-sm"
        />
        <div
          data-dot
          className="pointer-events-none invisible absolute start-0 top-0 z-10 size-3 rounded-full bg-[#e3261b] shadow"
        />
      </div>
    </div>
  );
};
