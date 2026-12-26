import {
  Star,
  MessageSquareText,
  ThumbsUp,
  AlertCircle,
  RefreshCw,
  BarChart3,
} from "lucide-react";

import StarRating from "./StarRating";

import type {
  EmployeeRatingSummary as EmployeeRatingSummaryData,
  RatingValue,
} from "@/modules/employee-reviews/employee-review.types";

import {
  RATING_DISTRIBUTION_ORDER,
  RATING_BAR_STYLES,
  formatRating,
  formatReviewCount,
  formatRatingPercentage,
  getAverageRatingLabel,
  normalizeRatingPercentage,
} from "@/modules/employee-reviews/employee-review.constants";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface EmployeeRatingSummaryProps {
  summary: EmployeeRatingSummaryData | null;

  loading?: boolean;

  error?: string | null;

  onRetry?: () => void;

  className?: string;
}

// ==========================================
// RATING DISTRIBUTION ROW PROPS
// ==========================================

interface RatingDistributionRowProps {
  rating: RatingValue;

  count: number;

  percentage: number;
}

// ==========================================
// FORMAT NUMBER
// ==========================================

function formatNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    return "0";
  }

  return new Intl.NumberFormat("en-BD").format(value);
}

// ==========================================
// GET AVERAGE RATING BADGE STYLE
// ==========================================

function getAverageRatingStyle(rating: number): string {
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return "bg-slate-100 text-slate-500";
  }

  if (rating >= 4.5) {
    return "bg-emerald-100 text-emerald-700";
  }

  if (rating >= 3.5) {
    return "bg-blue-100 text-blue-700";
  }

  if (rating >= 2.5) {
    return "bg-amber-100 text-amber-700";
  }

  if (rating >= 1.5) {
    return "bg-orange-100 text-orange-700";
  }

  return "bg-red-100 text-red-700";
}

// ==========================================
// RATING DISTRIBUTION ROW
// ==========================================

function RatingDistributionRow({
  rating,

  count,

  percentage,
}: RatingDistributionRowProps) {
  const normalizedPercentage = normalizeRatingPercentage(percentage);

  return (
    <div className="flex items-center gap-3">
      {/* STAR NUMBER */}

      <div className="flex w-9 shrink-0 items-center gap-1">
        <span className="text-sm font-semibold tabular-nums text-slate-700">
          {rating}
        </span>

        <Star size={13} className="fill-amber-400 text-amber-400" />
      </div>

      {/* DISTRIBUTION BAR */}

      <div
        aria-hidden="true"
        className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${RATING_BAR_STYLES[rating]}`}
          style={{
            width: `${normalizedPercentage}%`,
          }}
        />
      </div>

      {/* PERCENTAGE */}

      <span className="w-14 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-600 sm:text-sm">
        {formatRatingPercentage(normalizedPercentage)}
      </span>

      {/* REVIEW COUNT */}

      <span className="w-10 shrink-0 text-right text-xs tabular-nums text-slate-400">
        <span className="sr-only">Reviews:</span>

        {formatNumber(count)}
      </span>
    </div>
  );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function RatingSummarySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading employee rating summary"
      className="animate-pulse"
    >
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center">
        {/* AVERAGE RATING SKELETON */}

        <div className="flex flex-col items-center lg:w-48 lg:shrink-0">
          <div className="h-14 w-24 rounded-xl bg-slate-200" />

          <div className="mt-4 flex gap-2">
            {Array.from({
              length: 5,
            }).map((_, index) => (
              <div key={index} className="size-6 rounded-md bg-slate-200" />
            ))}
          </div>

          <div className="mt-4 h-6 w-24 rounded-full bg-slate-100" />

          <div className="mt-3 h-4 w-32 rounded-md bg-slate-100" />
        </div>

        {/* DISTRIBUTION SKELETON */}

        <div className="flex-1 space-y-4">
          {Array.from({
            length: 5,
          }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="h-4 w-9 rounded bg-slate-200" />

              <div className="h-2.5 flex-1 rounded-full bg-slate-100" />

              <div className="h-4 w-14 rounded bg-slate-100" />

              <div className="h-4 w-10 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>

      {/* STATS SKELETON */}

      <div className="mt-8 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3">
        {Array.from({
          length: 3,
        }).map((_, index) => (
          <div key={index} className="h-28 rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

// ==========================================
// EMPTY RATING STATE
// ==========================================

function EmptyRatingSummary() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-amber-100">
        <Star size={30} className="text-amber-500" />
      </div>

      <h3 className="mt-4 text-lg font-bold text-slate-900">No reviews yet</h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        This employee has not received any ratings or reviews yet.
      </p>

      <div className="mt-5">
        <StarRating value={0} readOnly size="lg" />
      </div>
    </div>
  );
}

// ==========================================
// RATING ERROR STATE
// ==========================================

function RatingSummaryError({
  error,

  onRetry,
}: {
  error: string;

  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-100 bg-red-50 px-5 py-8 text-center"
    >
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-100">
        <AlertCircle size={25} className="text-red-600" />
      </div>

      <h3 className="mt-3 text-sm font-bold text-red-800">
        Unable to load ratings
      </h3>

      <p className="mx-auto mt-2 max-w-sm break-words text-sm leading-6 text-red-600">
        {error}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
        >
          <RefreshCw size={15} />
          Try Again
        </button>
      )}
    </div>
  );
}

// ==========================================
// EMPLOYEE RATING SUMMARY
// ==========================================

export default function EmployeeRatingSummary({
  summary,

  loading = false,

  error = null,

  onRetry,

  className = "",
}: EmployeeRatingSummaryProps) {
  // ========================================
  // RATING STATISTICS
  // ========================================

  const averageRating = summary?.averageRating ?? 0;

  const totalReviews = summary?.totalReviews ?? 0;

  const fiveStarReviews = summary?.ratingDistribution[5] ?? 0;

  const fourStarReviews = summary?.ratingDistribution[4] ?? 0;

  const positiveReviews = fiveStarReviews + fourStarReviews;

  // Positive ratings = 4-star + 5-star.

  const positivePercentage =
    totalReviews > 0
      ? normalizeRatingPercentage((positiveReviews / totalReviews) * 100)
      : 0;

  const hasReviews = Boolean(summary?.hasReviews && totalReviews > 0);

  const averageRatingLabel = getAverageRatingLabel(averageRating);

  const averageRatingStyle = getAverageRatingStyle(averageRating);

  // ========================================
  // STATISTICS CARDS DATA
  // ========================================

  const stats = [
    {
      label: "Total Reviews",

      value: formatNumber(totalReviews),

      icon: MessageSquareText,

      iconStyle: "bg-indigo-100 text-indigo-600",

      valueStyle: "text-slate-900",
    },

    {
      label: "5-Star Reviews",

      value: formatNumber(fiveStarReviews),

      icon: Star,

      iconStyle: "bg-amber-100 text-amber-600",

      valueStyle: "text-slate-900",
    },

    {
      label: "4–5 Star Ratings",

      value: formatRatingPercentage(positivePercentage),

      icon: ThumbsUp,

      iconStyle: "bg-emerald-100 text-emerald-600",

      valueStyle: "text-emerald-600",
    },
  ];

  // ========================================
  // RENDER
  // ========================================

  return (
    <section
      aria-busy={loading}
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      {/* ==================================
          SECTION HEADER
      ================================== */}

      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50">
          <BarChart3 size={23} className="text-amber-600" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Ratings & Reviews
          </h2>

          <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
            Feedback and ratings from clients.
          </p>
        </div>
      </div>

      {/* ==================================
          LOADING STATE
      ================================== */}

      {loading ? (
        <RatingSummarySkeleton />
      ) : error ? (
        /* =================================
           ERROR STATE
        ================================= */

        <RatingSummaryError error={error} onRetry={onRetry} />
      ) : !summary ? (
        /* =================================
           SUMMARY UNAVAILABLE
        ================================= */

        <RatingSummaryError
          error="Rating information is currently unavailable."
          onRetry={onRetry}
        />
      ) : !hasReviews ? (
        /* =================================
           EMPTY STATE
        ================================= */

        <EmptyRatingSummary />
      ) : (
        /* =================================
           RATING SUMMARY CONTENT
        ================================= */

        <div>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center">
            {/* ==============================
                AVERAGE RATING
            ============================== */}

            <div className="flex flex-col items-center justify-center border-b border-slate-100 pb-6 lg:w-48 lg:shrink-0 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
              <div className="flex items-end gap-1">
                <span className="text-5xl font-extrabold leading-none tracking-tight tabular-nums text-slate-900 sm:text-6xl">
                  {formatRating(averageRating)}
                </span>

                <span className="mb-1 text-sm font-medium text-slate-400">
                  /5
                </span>
              </div>

              {/* AVERAGE STARS */}

              <div className="mt-4">
                <StarRating value={averageRating} readOnly size="lg" />
              </div>

              {/* AVERAGE RATING LABEL */}

              <span
                className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${averageRatingStyle}`}
              >
                {averageRatingLabel}
              </span>

              {/* TOTAL REVIEWS */}

              <p className="mt-3 text-center text-xs text-slate-500">
                Based on{" "}
                <span className="font-semibold text-slate-700">
                  {formatReviewCount(totalReviews)}
                </span>
              </p>
            </div>

            {/* ==============================
                RATING DISTRIBUTION
            ============================== */}

            <div className="min-w-0 flex-1">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-800">
                  Rating Distribution
                </h3>

                <span className="text-xs text-slate-400">Reviews</span>
              </div>

              <div className="space-y-4">
                {RATING_DISTRIBUTION_ORDER.map((rating) => (
                  <RatingDistributionRow
                    key={rating}
                    rating={rating}
                    count={summary.ratingDistribution[rating] ?? 0}
                    percentage={summary.ratingPercentages[rating] ?? 0}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* =================================
              RATING STATISTICS CARDS
          ================================= */}

          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-col sm:items-start"
                >
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.iconStyle}`}
                  >
                    <Icon size={19} />
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`text-2xl font-bold tracking-tight tabular-nums ${item.valueStyle}`}
                    >
                      {item.value}
                    </p>

                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {item.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* =================================
              REVIEW INFORMATION
          ================================= */}

          <p className="mt-5 text-center text-xs leading-5 text-slate-400">
            Ratings are based on feedback from clients with accepted job
            applications.
          </p>
        </div>
      )}
    </section>
  );
}
