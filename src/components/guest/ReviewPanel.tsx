"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";

export type GuestReview = { rating: number; comment: string };

type ReviewPanelProps = {
  initial: GuestReview | null;
  onSubmit: (review: GuestReview) => Promise<boolean>;
  onClose: () => void;
};

/** Stars and an optional comment, shown after the guest asks for the bill. */
export const ReviewPanel = ({ initial, onSubmit, onClose }: ReviewPanelProps) => {
  const { t, num } = useI18n();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [state, setState] = useState<"editing" | "sent" | "failed">("editing");
  const [sending, startSending] = useTransition();

  const submit = () =>
    startSending(async () => {
      setState((await onSubmit({ rating, comment: comment.trim() })) ? "sent" : "failed");
    });

  if (state === "sent") {
    return (
      <div className="menu-theme flex flex-col items-center px-6 pt-10 pb-8 text-center" style={{ background: "var(--m-bg)" }}>
        <Stars value={rating} size="size-9" />
        <h2 className="menu-display mt-5 text-3xl">{t("review.thanks")}</h2>
        <p className="menu-muted mt-2 max-w-[28ch] text-sm">{t("review.thanksHint")}</p>
        <button type="button" onClick={onClose} className="menu-accent menu-radius mt-7 w-full py-3.5 font-semibold">
          {t("common.close")}
        </button>
      </div>
    );
  }

  return (
    <div className="menu-theme flex flex-col px-6 pt-7 pb-6" style={{ background: "var(--m-bg)" }}>
      <h2 className="menu-display text-3xl leading-none">{t("review.title")}</h2>
      <p className="menu-muted mt-2 text-sm">{t("review.subtitle")}</p>

      <div role="radiogroup" aria-label={t("review.ratingLabel")} className="mt-6 flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={t("review.stars", { n: num(value) })}
            onClick={() => setRating(value)}
            className="rounded-full p-1 transition-transform active:scale-90"
          >
            <Star filled={value <= rating} className="size-11" />
          </button>
        ))}
      </div>
      <p className="mt-2 h-5 text-center text-sm font-semibold" aria-live="polite">
        {rating > 0 && t(`review.word.${rating}` as "review.word.1")}
      </p>

      <label className="mt-4 block">
        <span className="text-sm font-semibold">{t("review.commentLabel")}</span>
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={600}
          rows={3}
          placeholder={t("review.commentPlaceholder")}
          className="menu-surface menu-radius menu-line mt-1.5 block w-full resize-none border px-3.5 py-3 text-[0.95rem] outline-none focus:border-[var(--m-accent)]"
        />
      </label>

      {state === "failed" && (
        <p role="alert" className="mt-3 text-sm font-semibold" style={{ color: "var(--m-accent)" }}>
          {t("review.failed")}
        </p>
      )}

      <div className="mt-5 grid grid-cols-[auto_1fr] gap-2">
        <button type="button" onClick={onClose} className="menu-radius menu-line border px-5 py-3.5 text-sm font-semibold">
          {t("review.later")}
        </button>
        <button type="button" disabled={rating === 0 || sending} onClick={submit} className={clsx("menu-accent menu-radius py-3.5 font-semibold transition-opacity", (rating === 0 || sending) && "opacity-50")}>
          {sending ? "…" : t("review.send")}
        </button>
      </div>
    </div>
  );
};

const Star = ({ filled, className }: { filled: boolean; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path
      d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z"
      fill={filled ? "var(--m-accent)" : "none"}
      stroke={filled ? "var(--m-accent)" : "color-mix(in oklab, var(--m-ink) 35%, transparent)"}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

const Stars = ({ value, size }: { value: number; size: string }) => (
  <span className="flex gap-1">
    {[1, 2, 3, 4, 5].map((index) => (
      <Star key={index} filled={index <= value} className={size} />
    ))}
  </span>
);
