"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import clsx from "clsx";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  /** Element to render into; defaults to document.body. Used by the phone preview. */
  container?: HTMLElement | null;
  className?: string;
  side?: "bottom" | "end";
};

const noopSubscribe = () => () => {};
/** True only after hydration, so the portal never causes a server/client mismatch. */
const useIsClient = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Bottom sheet on phones, side panel on wide screens (`side="end"`). Stays
 * mounted while it animates out so the exit is as smooth as the entrance.
 */
export const Sheet = ({ open, onClose, label, children, container, className, side = "bottom" }: SheetProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const previousFocus = useRef<HTMLElement | null>(null);
  const isClient = useIsClient();

  useEffect(() => {
    if (!isClient) return;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    const root = rootRef.current;
    if (!panel || !backdrop || !root) return;
    const duration = reducedMotion() ? 0 : 1;
    const hidden = side === "bottom" ? { yPercent: 100, xPercent: 0 } : { xPercent: document.documentElement.dir === "rtl" ? -100 : 100, yPercent: 0 };

    if (open) {
      previousFocus.current = document.activeElement as HTMLElement | null;
      gsap.set(root, { visibility: "visible" });
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.3 * duration });
      gsap.fromTo(panel, hidden, { xPercent: 0, yPercent: 0, duration: 0.5 * duration, ease: "expo.out" });
      panel.focus({ preventScroll: true });
    } else {
      gsap.to(backdrop, { opacity: 0, duration: 0.2 * duration });
      gsap.to(panel, {
        ...hidden,
        duration: 0.28 * duration,
        ease: "power3.in",
        onComplete: () => {
          gsap.set(root, { visibility: "hidden" });
        },
      });
      previousFocus.current?.focus?.({ preventScroll: true });
    }
  }, [open, side, isClient]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!isClient) return null;

  return createPortal(
    <div
      ref={rootRef}
      className={clsx(container ? "absolute" : "fixed", "inset-0 z-50")}
      style={{ visibility: "hidden" }}
      aria-hidden={!open}
    >
      <div ref={backdropRef} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={titleId}
        tabIndex={-1}
        className={clsx(
          "absolute flex flex-col overflow-hidden outline-none",
          side === "bottom" ? "inset-x-0 bottom-0 max-h-[92%]" : "inset-y-0 end-0 w-full max-w-md",
          className,
        )}
      >
        <span id={titleId} className="sr-only">
          {label}
        </span>
        {children}
      </div>
    </div>,
    container ?? document.body,
  );
};
