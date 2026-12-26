"use client";

import {
  MessageSquareText,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Star,
} from "lucide-react";

import EmployeeReviewCard from "./EmployeeReviewCard";

import type {
  PublicEmployeeReview,
  EmployeeReviewPagination,
} from "@/modules/employee-reviews/employee-review.types";

import { formatReviewCount } from "@/modules/employee-reviews/employee-review.constants";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface EmployeeReviewListProps {
  reviews: PublicEmployeeReview[];

  pagination: EmployeeReviewPagination | null;

  loading?: boolean;

  error?: string | null;

  onPageChange: (page: number) => void;

  onRefresh?: () => void;

  onRetry?: () => void;

  className?: string;
}

// ==========================================
// FORMAT NUMBER
// ==========================================

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-BD").format(value);
}

// ==========================================
// REVIEW CARD LOADING SKELETON
// ==========================================

function ReviewCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      {/* REVIEWER INFORMATION */}

      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-3">
          <div className="size-12 shrink-0 rounded-full bg-slate-200" />

          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 max-w-full rounded bg-slate-200" />

            <div className="h-3 w-24 max-w-full rounded bg-slate-100" />
          </div>
        </div>

        <div className="h-6 w-16 shrink-0 rounded-full bg-slate-100" />
      </div>

      {/* STAR RATING */}

      <div className="mt-5 flex items-center gap-1.5">
        {Array.from({
          length: 5,
        }).map((_, index) => (
          <div key={index} className="size-5 rounded-md bg-slate-200" />
        ))}

        <div className="ml-2 h-4 w-8 rounded bg-slate-100" />
      </div>

      {/* REVIEW COMMENT */}

      <div className="mt-4 space-y-2">
        <div className="h-3 w-full rounded bg-slate-100" />

        <div className="h-3 w-5/6 rounded bg-slate-100" />

        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>

      {/* FOOTER */}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="h-3 w-40 rounded bg-slate-100" />
      </div>
    </div>
  );
}

// ==========================================
// REVIEW LIST LOADING STATE
// ==========================================

function ReviewListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading employee reviews"
      className="space-y-4"
    >
      {Array.from({
        length: 3,
      }).map((_, index) => (
        <ReviewCardSkeleton key={index} />
      ))}
    </div>
  );
}

// ==========================================
// EMPTY REVIEW STATE
// ==========================================

function EmptyReviewList({
  hasReviews = false,

  onPrevious,
}: {
  hasReviews?: boolean;

  onPrevious?: () => void;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-indigo-100">
        <MessageSquareText size={30} className="text-indigo-600" />
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">
        {hasReviews ? "No reviews on this page" : "No reviews yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {hasReviews
          ? "Go back to an earlier page to view available reviews."
          : "Reviews submitted by clients will appear here."}
      </p>

      {!hasReviews && (
        <div className="mt-5 flex items-center gap-1">
          {Array.from({
            length: 5,
          }).map((_, index) => (
            <Star key={index} size={20} className="text-slate-300" />
          ))}
        </div>
      )}

      {hasReviews && onPrevious && (
        <button
          type="button"
          onClick={onPrevious}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <ChevronLeft size={16} />
          Previous Page
        </button>
      )}
    </div>
  );
}

// ==========================================
// REVIEW LIST ERROR STATE
// ==========================================

function ReviewListError({
  error,

  onRetry,
}: {
  error: string;

  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 px-5 py-10 text-center"
    >
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-100">
        <AlertCircle size={28} className="text-red-600" />
      </div>

      <h3 className="mt-4 text-base font-bold text-red-900">
        Unable to load reviews
      </h3>

      <p className="mx-auto mt-2 max-w-md break-words text-sm leading-6 text-red-600">
        {error}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      )}
    </div>
  );
}

// ==========================================
// PAGINATION PROPS
// ==========================================

interface ReviewPaginationProps {
  pagination: EmployeeReviewPagination;

  loading?: boolean;

  onPageChange: (page: number) => void;
}

// ==========================================
// REVIEW PAGINATION
// ==========================================

function ReviewPagination({
  pagination,

  loading = false,

  onPageChange,
}: ReviewPaginationProps) {
  const { page, totalPages, total, hasNextPage, hasPreviousPage } = pagination;

  // No pagination needed when there
  // are no reviews or only one page.

  if (total <= 0 || (totalPages <= 1 && page <= 1)) {
    return null;
  }

  const canGoPrevious = hasPreviousPage && page > 1;

  const canGoNext = hasNextPage && page < totalPages;

  // ========================================
  // PREVIOUS PAGE
  // ========================================

  const handlePrevious = () => {
    if (loading || !canGoPrevious) {
      return;
    }

    const previousPage = Math.max(1, Math.min(page - 1, totalPages));

    onPageChange(previousPage);
  };

  // ========================================
  // NEXT PAGE
  // ========================================

  const handleNext = () => {
    if (loading || !canGoNext) {
      return;
    }

    onPageChange(page + 1);
  };

  // ========================================
  // RENDER PAGINATION
  // ========================================

  return (
    <nav
      aria-label="Employee reviews pagination"
      className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"
    >
      {/* PAGE INFORMATION */}

      <div className="text-sm text-slate-500">
        Page{" "}
        <span className="font-semibold text-slate-900">
          {formatNumber(page)}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-slate-900">
          {formatNumber(totalPages)}
        </span>
      </div>

      {/* PAGINATION BUTTONS */}

      <div className="flex w-full items-center gap-2 sm:w-auto">
        {/* PREVIOUS BUTTON */}

        <button
          type="button"
          onClick={handlePrevious}
          disabled={loading || !canGoPrevious}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:text-sm"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        {/* NEXT BUTTON */}

        <button
          type="button"
          onClick={handleNext}
          disabled={loading || !canGoNext}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:text-sm"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}

// ==========================================
// EMPLOYEE REVIEW LIST
// ==========================================

export default function EmployeeReviewList({
  reviews,

  pagination,

  loading = false,

  error = null,

  onPageChange,

  onRefresh,

  onRetry,

  className = "",
}: EmployeeReviewListProps) {
  // ========================================
  // REVIEW INFORMATION
  // ========================================

  const totalReviews = pagination?.total ?? reviews.length;

  const currentPage = pagination?.page ?? 1;

  const pageLimit = pagination?.limit ?? 10;

  const startIndex = reviews.length > 0 ? (currentPage - 1) * pageLimit + 1 : 0;

  const endIndex =
    reviews.length > 0
      ? Math.min(startIndex + reviews.length - 1, totalReviews)
      : 0;

  const retryAction = onRetry ?? onRefresh;

  // ========================================
  // PREVIOUS AVAILABLE PAGE
  // ========================================

  const handlePreviousAvailablePage = () => {
    if (loading || !pagination || pagination.page <= 1) {
      return;
    }

    const previousPage = Math.max(
      1,
      Math.min(pagination.page - 1, pagination.totalPages),
    );

    onPageChange(previousPage);
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <section aria-busy={loading} className={`space-y-5 ${className}`}>
      {/* ==================================
          SECTION HEADER
      ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
            <MessageSquareText size={22} className="text-indigo-600" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Client Reviews
            </h2>

            <p
              aria-live="polite"
              className="mt-1 text-xs text-slate-500 sm:text-sm"
            >
              {loading
                ? "Loading reviews..."
                : error
                  ? "Review information unavailable"
                  : formatReviewCount(totalReviews)}
            </p>
          </div>
        </div>

        {/* REFRESH BUTTON */}

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        )}
      </div>

      {/* ==================================
          REVIEW RANGE INFORMATION
      ================================== */}

      {!loading && !error && reviews.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-xs text-slate-500 sm:text-sm">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {formatNumber(startIndex)}–{formatNumber(endIndex)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {formatNumber(totalReviews)}
            </span>{" "}
            reviews
          </p>

          <span className="text-xs font-medium text-slate-500">
            Latest first
          </span>
        </div>
      )}

      {/* ==================================
          LOADING STATE
      ================================== */}

      {loading ? (
        <ReviewListSkeleton />
      ) : error ? (
        /* =================================
           ERROR STATE
        ================================= */

        <ReviewListError error={error} onRetry={retryAction} />
      ) : reviews.length === 0 ? (
        /* =================================
           EMPTY STATE
        ================================= */

        <EmptyReviewList
          hasReviews={totalReviews > 0}
          onPrevious={currentPage > 1 ? handlePreviousAvailablePage : undefined}
        />
      ) : (
        /* =================================
           REVIEW CARDS
        ================================= */

        <div className="space-y-4">
          {reviews.map((review) => (
            <EmployeeReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}

      {/* ==================================
          PAGINATION
      ================================== */}

      {!error && pagination && (reviews.length > 0 || loading) && (
        <ReviewPagination
          pagination={pagination}
          loading={loading}
          onPageChange={onPageChange}
        />
      )}
    </section>
  );
}
