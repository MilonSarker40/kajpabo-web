"use client";

import { useState } from "react";

import StarRating from "./StarRating";
import EmployeeRatingSummary from "./EmployeeRatingSummary";
import EmployeeReviewList from "./EmployeeReviewList";

import { useEmployeeReviews } from "@/modules/employee-reviews/hooks/useEmployeeReviews";
import { useEmployeeReviewStore } from "@/modules/employee-reviews/employee-review.store";
import {
  DEFAULT_REVIEW_PAGE,
  DEFAULT_REVIEW_LIMIT,
  formatReviewCount,
} from "@/modules/employee-reviews/employee-review.constants";

interface Props {
  employeeId: string;
}

// Read-only badge. The section below owns the API requests.
export function EmployeeRatingBadge({ employeeId }: Props) {
  const summary = useEmployeeReviewStore((state) =>
    state.summaryEmployeeId === employeeId ? state.ratingSummary : null,
  );

  const loading = useEmployeeReviewStore((state) =>
    state.summaryEmployeeId === employeeId ? state.loadingRatingSummary : false,
  );

  const error = useEmployeeReviewStore((state) =>
    state.summaryEmployeeId === employeeId ? state.ratingSummaryError : null,
  );

  if (loading || error || !summary) return null;

  return (
    <a
      href="#employee-reviews"
      className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 transition hover:bg-amber-100"
      aria-label="View employee ratings and reviews"
    >
      <StarRating
        value={summary.averageRating}
        size="sm"
        readOnly
        showValue={summary.hasReviews}
      />
      <span className="text-xs font-medium text-slate-600">
        {summary.hasReviews
          ? formatReviewCount(summary.totalReviews)
          : "No reviews yet"}
      </span>
    </a>
  );
}

function EmployeeReviewsContent({ employeeId }: Props) {
  const [page, setPage] = useState(DEFAULT_REVIEW_PAGE);

  const {
    ratingSummary,
    employeeReviews,
    employeeReviewsPagination,
    loadingRatingSummary,
    loadingEmployeeReviews,
    ratingSummaryError,
    employeeReviewsError,
    refreshRatingSummary,
    refreshEmployeeReviews,
  } = useEmployeeReviews({
    employeeId,
    page,
    limit: DEFAULT_REVIEW_LIMIT,
    autoFetch: true,
  });

  const retrySummary = () => {
    void refreshRatingSummary().catch(() => undefined);
  };

  const refreshReviews = () => {
    void refreshEmployeeReviews().catch(() => undefined);
    void refreshRatingSummary().catch(() => undefined);
  };

  return (
    <div id="employee-reviews" className="scroll-mt-24 space-y-6">
      <EmployeeRatingSummary
        summary={ratingSummary}
        loading={loadingRatingSummary}
        error={ratingSummaryError}
        onRetry={retrySummary}
      />

      <EmployeeReviewList
        reviews={employeeReviews}
        pagination={employeeReviewsPagination}
        loading={loadingEmployeeReviews}
        error={employeeReviewsError}
        onPageChange={setPage}
        onRefresh={refreshReviews}
        onRetry={refreshReviews}
      />
    </div>
  );
}

export default function EmployeeReviewsSection({ employeeId }: Props) {
  if (!employeeId) return null;

  // Reset pagination when switching employees.
  return <EmployeeReviewsContent key={employeeId} employeeId={employeeId} />;
}
