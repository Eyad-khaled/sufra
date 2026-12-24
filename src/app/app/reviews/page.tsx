import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { requireStaff } from "@/lib/auth/session";
import { makeI18n } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { getRestaurant, getReviews } from "@/lib/queries";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const { membership } = await requireStaff(["owner", "manager"], "/app/reviews");
  const [restaurant, reviews, locale] = await Promise.all([getRestaurant(membership.restaurantId), getReviews(membership.restaurantId), getLocale()]);
  if (!restaurant) throw new Error("Restaurant not found");
  const { t, num, time } = makeI18n(locale, restaurant.arabicDigits);

  const count = reviews.length;
  const average = count ? reviews.reduce((sum, review) => sum + review.rating, 0) / count : 0;
  const byStars = [5, 4, 3, 2, 1].map((stars) => ({ stars, n: reviews.filter((review) => review.rating === stars).length }));
  const localeTag = locale === "ar" ? (restaurant.arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB";
  const day = new Intl.DateTimeFormat(localeTag, { day: "numeric", month: "short" });
  const averageText = new Intl.NumberFormat(localeTag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(average);

  return (
    <>
      <PageHeader title={t("reviews.title")} subtitle={t("reviews.subtitle")} />

      {count === 0 ? (
        <section className="card py-16 text-center">
          <Stars value={0} className="mx-auto justify-center" />
          <p className="mt-4 font-semibold">{t("reviews.none")}</p>
          <p className="mx-auto mt-1 max-w-[40ch] text-sm text-stone">{t("reviews.noneHint")}</p>
        </section>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
          <section className="card p-5 lg:sticky lg:top-6" aria-label={t("reviews.summary")}>
            <p className="font-display text-6xl leading-none font-extrabold tabular">{averageText}</p>
            <Stars value={Math.round(average)} className="mt-3" />
            <p className="mt-2 text-sm text-stone">{t("reviews.count", { n: num(count) })}</p>
            <ul className="mt-5 space-y-1.5">
              {byStars.map(({ stars, n }) => (
                <li key={stars} className="grid grid-cols-[1.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-sm">
                  <span className="font-semibold tabular">{num(stars)}★</span>
                  <span className="h-2 overflow-hidden rounded-full bg-sand" aria-hidden>
                    <span className="block h-full rounded-full bg-saffron" style={{ width: `${(n / count) * 100}%` }} />
                  </span>
                  <span className="text-end text-stone tabular" aria-label={t("reviews.ofStars", { n: num(n), stars: num(stars) })}>
                    {num(n)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <ul className="space-y-3">
            {reviews.map((review) => (
              <li key={review.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold">{review.name ?? <span className="text-stone">{t("orders.anonymous")}</span>}</p>
                  <p className="text-xs text-stone tabular">
                    {review.tableLabel && `${t("common.table", { label: review.tableLabel })} · `}
                    {day.format(review.createdAt)} · {time(review.createdAt)}
                  </p>
                </div>
                <Stars value={review.rating} className="mt-1.5" label={t("review.stars", { n: num(review.rating) })} />
                {review.comment && <p className="mt-2 text-[0.95rem] leading-relaxed whitespace-pre-line">{review.comment}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

const Stars = ({ value, className, label }: { value: number; className?: string; label?: string }) => (
  <span className={`flex gap-0.5 ${className ?? ""}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {[1, 2, 3, 4, 5].map((index) => (
      <svg key={index} viewBox="0 0 24 24" className="size-5">
        <path
          d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z"
          className={index <= value ? "fill-saffron stroke-saffron-deep" : "fill-none stroke-line"}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    ))}
  </span>
);
