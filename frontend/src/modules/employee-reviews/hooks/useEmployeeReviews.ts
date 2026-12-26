"use client";

import { useCallback, useEffect } from "react";

import { useEmployeeReviewStore } from "../employee-review.store";

import {
  DEFAULT_REVIEW_PAGE,
  DEFAULT_REVIEW_LIMIT,
} from "../employee-review.constants";

import type { EmployeeReviewQueryParams } from "../employee-review.types";

// ==========================================
// HOOK OPTIONS
// ==========================================

interface UseEmployeeReviewsOptions {
  employeeId?: string;

  applicationId?: string;

  autoFetch?: boolean;

  fetchMine?: boolean;

  page?: number;

  limit?: number;
}

// ==========================================
// EMPLOYEE REVIEW HOOK
// ==========================================

export function useEmployeeReviews(options: UseEmployeeReviewsOptions = {}) {
  const {
    employeeId,

    applicationId,

    autoFetch = true,

    fetchMine = false,

    page = DEFAULT_REVIEW_PAGE,

    limit = DEFAULT_REVIEW_LIMIT,
  } = options;

  // ========================================
  // CLIENT REVIEWS STATE
  // ========================================

  const myReviews = useEmployeeReviewStore((state) => state.myReviews);

  const myReviewsPagination = useEmployeeReviewStore(
    (state) => state.myReviewsPagination,
  );

  // ========================================
  // APPLICATION REVIEW STATE
  // ========================================

  const applicationReviews = useEmployeeReviewStore(
    (state) => state.applicationReviews,
  );

  const applicationReviewLoading = useEmployeeReviewStore(
    (state) => state.applicationReviewLoading,
  );

  const applicationReviewErrors = useEmployeeReviewStore(
    (state) => state.applicationReviewErrors,
  );

  // ========================================
  // PUBLIC EMPLOYEE REVIEWS STATE
  // ========================================

  const storedEmployeeReviews = useEmployeeReviewStore(
    (state) => state.employeeReviews,
  );

  const storedEmployeeReviewsPagination = useEmployeeReviewStore(
    (state) => state.employeeReviewsPagination,
  );

  const selectedEmployeeId = useEmployeeReviewStore(
    (state) => state.selectedEmployeeId,
  );

  // ========================================
  // RATING SUMMARY STATE
  // ========================================

  const storedRatingSummary = useEmployeeReviewStore(
    (state) => state.ratingSummary,
  );

  const summaryEmployeeId = useEmployeeReviewStore(
    (state) => state.summaryEmployeeId,
  );

  // ========================================
  // LOADING STATES
  // ========================================

  const loadingMyReviews = useEmployeeReviewStore(
    (state) => state.loadingMyReviews,
  );

  const storedLoadingEmployeeReviews = useEmployeeReviewStore(
    (state) => state.loadingEmployeeReviews,
  );

  const storedLoadingRatingSummary = useEmployeeReviewStore(
    (state) => state.loadingRatingSummary,
  );

  // ========================================
  // SUBMISSION STATES
  // ========================================

  const submitting = useEmployeeReviewStore((state) => state.submitting);

  const updatingReviewId = useEmployeeReviewStore(
    (state) => state.updatingReviewId,
  );

  // ========================================
  // ERROR STATES
  // ========================================

  const error = useEmployeeReviewStore((state) => state.error);

  const myReviewsError = useEmployeeReviewStore(
    (state) => state.myReviewsError,
  );

  const storedEmployeeReviewsError = useEmployeeReviewStore(
    (state) => state.employeeReviewsError,
  );

  const storedRatingSummaryError = useEmployeeReviewStore(
    (state) => state.ratingSummaryError,
  );

  // ========================================
  // FETCH ACTIONS
  // ========================================

  const fetchMyReviews = useEmployeeReviewStore(
    (state) => state.fetchMyReviews,
  );

  const fetchApplicationReview = useEmployeeReviewStore(
    (state) => state.fetchApplicationReview,
  );

  const fetchEmployeeReviews = useEmployeeReviewStore(
    (state) => state.fetchEmployeeReviews,
  );

  const fetchRatingSummary = useEmployeeReviewStore(
    (state) => state.fetchRatingSummary,
  );

  // ========================================
  // CREATE / UPDATE ACTIONS
  // ========================================

  const createReview = useEmployeeReviewStore((state) => state.createReview);

  const updateReview = useEmployeeReviewStore((state) => state.updateReview);

  // ========================================
  // STORE HELPERS
  // ========================================

  const getApplicationReview = useEmployeeReviewStore(
    (state) => state.getApplicationReview,
  );

  const hasReviewedApplication = useEmployeeReviewStore(
    (state) => state.hasReviewedApplication,
  );

  const clearApplicationReview = useEmployeeReviewStore(
    (state) => state.clearApplicationReview,
  );

  const clearEmployeeReviews = useEmployeeReviewStore(
    (state) => state.clearEmployeeReviews,
  );

  const clearRatingSummary = useEmployeeReviewStore(
    (state) => state.clearRatingSummary,
  );

  const clearError = useEmployeeReviewStore((state) => state.clearError);

  const resetStore = useEmployeeReviewStore((state) => state.resetStore);

  // ========================================
  // SAFE PUBLIC EMPLOYEE STATE
  // ========================================

  // Prevent displaying a previous employee's
  // reviews when navigating between profiles.

  const matchesEmployee = !employeeId || selectedEmployeeId === employeeId;

  const matchesSummary = !employeeId || summaryEmployeeId === employeeId;

  const employeeReviews = matchesEmployee ? storedEmployeeReviews : [];

  const employeeReviewsPagination = matchesEmployee
    ? storedEmployeeReviewsPagination
    : null;

  const ratingSummary = matchesSummary ? storedRatingSummary : null;

  const loadingEmployeeReviews = matchesEmployee
    ? storedLoadingEmployeeReviews
    : Boolean(autoFetch && employeeId);

  const loadingRatingSummary = matchesSummary
    ? storedLoadingRatingSummary
    : Boolean(autoFetch && employeeId);

  const employeeReviewsError = matchesEmployee
    ? storedEmployeeReviewsError
    : null;

  const ratingSummaryError = matchesSummary ? storedRatingSummaryError : null;

  // ========================================
  // SELECTED APPLICATION REVIEW
  // ========================================

  const applicationReview = applicationId
    ? applicationReviews[applicationId]
    : undefined;

  const selectedApplicationReviewError = applicationId
    ? (applicationReviewErrors[applicationId] ?? null)
    : null;

  const loadingApplicationReview = applicationId
    ? Boolean(
        applicationReviewLoading[applicationId] ||
        (autoFetch &&
          applicationReview === undefined &&
          !selectedApplicationReviewError),
      )
    : false;

  // ========================================
  // APPLICATION REVIEW CHECK STATUS
  // ========================================

  const isApplicationReviewChecked =
    Boolean(applicationId) &&
    applicationReview !== undefined &&
    !loadingApplicationReview &&
    !selectedApplicationReviewError;

  const isApplicationReviewed =
    isApplicationReviewChecked && Boolean(applicationReview);

  const canCreateReview =
    isApplicationReviewChecked && applicationReview === null;

  const canEditReview =
    isApplicationReviewChecked && Boolean(applicationReview);

  // ========================================
  // AUTO FETCH CLIENT REVIEWS
  // ========================================

  useEffect(() => {
    if (!autoFetch || !fetchMine) {
      return;
    }

    void fetchMyReviews({
      page,
      limit,
    }).catch(() => {
      // Error is already stored in Zustand.
    });
  }, [autoFetch, fetchMine, page, limit, fetchMyReviews]);

  // ========================================
  // AUTO FETCH APPLICATION REVIEW
  // ========================================

  useEffect(() => {
    if (!autoFetch || !applicationId) {
      return;
    }

    void fetchApplicationReview(applicationId).catch(() => {
      // Error is already stored in Zustand.
    });
  }, [autoFetch, applicationId, fetchApplicationReview]);

  // ========================================
  // AUTO FETCH PUBLIC EMPLOYEE REVIEWS
  // ========================================

  useEffect(() => {
    if (!autoFetch || !employeeId) {
      return;
    }

    void fetchEmployeeReviews(employeeId, {
      page,
      limit,
    }).catch(() => {
      // Error is already stored in Zustand.
    });
  }, [autoFetch, employeeId, page, limit, fetchEmployeeReviews]);

  // ========================================
  // AUTO FETCH EMPLOYEE RATING SUMMARY
  // ========================================

  useEffect(() => {
    if (!autoFetch || !employeeId) {
      return;
    }

    void fetchRatingSummary(employeeId).catch(() => {
      // Error is already stored in Zustand.
    });
  }, [autoFetch, employeeId, fetchRatingSummary]);

  // ========================================
  // REFRESH MY REVIEWS
  // ========================================

  const refreshMyReviews = useCallback(
    (params?: EmployeeReviewQueryParams) => {
      return fetchMyReviews(
        params ?? {
          page,
          limit,
        },
      );
    },
    [fetchMyReviews, page, limit],
  );

  // ========================================
  // REFRESH APPLICATION REVIEW
  // ========================================

  const refreshApplicationReview = useCallback(async () => {
    if (!applicationId) {
      return null;
    }

    return fetchApplicationReview(applicationId);
  }, [applicationId, fetchApplicationReview]);

  // ========================================
  // REFRESH PUBLIC EMPLOYEE REVIEWS
  // ========================================

  const refreshEmployeeReviews = useCallback(
    async (params?: EmployeeReviewQueryParams) => {
      if (!employeeId) {
        return null;
      }

      return fetchEmployeeReviews(
        employeeId,
        params ?? {
          page,
          limit,
        },
      );
    },
    [employeeId, page, limit, fetchEmployeeReviews],
  );

  // ========================================
  // REFRESH RATING SUMMARY
  // ========================================

  const refreshRatingSummary = useCallback(async () => {
    if (!employeeId) {
      return null;
    }

    return fetchRatingSummary(employeeId);
  }, [employeeId, fetchRatingSummary]);

  // ========================================
  // REFRESH ALL REQUESTED REVIEW DATA
  // ========================================

  const refreshAll = useCallback(async () => {
    const requests: Promise<unknown>[] = [];

    if (fetchMine) {
      requests.push(
        fetchMyReviews({
          page,
          limit,
        }),
      );
    }

    if (applicationId) {
      requests.push(fetchApplicationReview(applicationId));
    }

    if (employeeId) {
      requests.push(
        fetchEmployeeReviews(employeeId, {
          page,
          limit,
        }),

        fetchRatingSummary(employeeId),
      );
    }

    return Promise.allSettled(requests);
  }, [
    fetchMine,
    applicationId,
    employeeId,
    page,
    limit,
    fetchMyReviews,
    fetchApplicationReview,
    fetchEmployeeReviews,
    fetchRatingSummary,
  ]);

  // ========================================
  // COMBINED LOADING STATE
  // ========================================

  const loading =
    (fetchMine && loadingMyReviews) ||
    (Boolean(applicationId) && loadingApplicationReview) ||
    (Boolean(employeeId) && (loadingEmployeeReviews || loadingRatingSummary));

  // ========================================
  // RETURN HOOK
  // ========================================

  return {
    // CLIENT REVIEWS

    myReviews,
    myReviewsPagination,

    // APPLICATION REVIEWS

    applicationReviews,
    applicationReview,
    applicationReviewLoading,
    applicationReviewErrors,
    selectedApplicationReviewError,

    // APPLICATION REVIEW STATUS

    isApplicationReviewChecked,
    isApplicationReviewed,
    canCreateReview,
    canEditReview,

    // PUBLIC EMPLOYEE REVIEWS

    employeeReviews,
    employeeReviewsPagination,
    selectedEmployeeId,

    // RATING SUMMARY

    ratingSummary,
    summaryEmployeeId,

    // LOADING STATES

    loading,
    loadingMyReviews,
    loadingApplicationReview,
    loadingEmployeeReviews,
    loadingRatingSummary,

    // SUBMISSION STATES

    submitting,
    updatingReviewId,

    // ERROR STATES

    error,
    myReviewsError,
    employeeReviewsError,
    ratingSummaryError,

    // FETCH ACTIONS

    fetchMyReviews,
    fetchApplicationReview,
    fetchEmployeeReviews,
    fetchRatingSummary,

    // REVIEW ACTIONS

    createReview,
    updateReview,

    // REFRESH ACTIONS

    refreshMyReviews,
    refreshApplicationReview,
    refreshEmployeeReviews,
    refreshRatingSummary,
    refreshAll,

    // STORE HELPERS

    getApplicationReview,
    hasReviewedApplication,
    clearApplicationReview,
    clearEmployeeReviews,
    clearRatingSummary,
    clearError,
    resetStore,
  };
}

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default useEmployeeReviews;
