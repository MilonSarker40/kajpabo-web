import { create } from "zustand";
import axios from "axios";

import employeeReviewApi from "./employee-review.api";

import type {
  EmployeeReview,
  PublicEmployeeReview,
  EmployeeRatingSummary,
  EmployeeReviewPagination,
  EmployeeReviewQueryParams,
  EmployeeReviewListResponse,
  PublicEmployeeReviewListResponse,
  CreateEmployeeReviewPayload,
  UpdateEmployeeReviewPayload,
} from "./employee-review.types";

// ==========================================
// EMPLOYEE REVIEW DATA STATE
// ==========================================

interface EmployeeReviewDataState {
  // CLIENT REVIEWS

  myReviews: EmployeeReview[];

  myReviewsPagination: EmployeeReviewPagination | null;

  myReviewsQuery: EmployeeReviewQueryParams | null;

  // APPLICATION REVIEWS

  applicationReviews: Record<string, EmployeeReview | null | undefined>;

  applicationReviewLoading: Record<string, boolean>;

  applicationReviewErrors: Record<string, string | null>;

  // PUBLIC EMPLOYEE REVIEWS

  employeeReviews: PublicEmployeeReview[];

  employeeReviewsPagination: EmployeeReviewPagination | null;

  employeeReviewsQuery: EmployeeReviewQueryParams;

  selectedEmployeeId: string | null;

  // RATING SUMMARY

  ratingSummary: EmployeeRatingSummary | null;

  summaryEmployeeId: string | null;

  // LOADING STATES

  loadingMyReviews: boolean;

  loadingEmployeeReviews: boolean;

  loadingRatingSummary: boolean;

  // SUBMISSION STATES

  submitting: boolean;

  updatingReviewId: string | null;

  // ERROR STATES

  error: string | null;

  myReviewsError: string | null;

  employeeReviewsError: string | null;

  ratingSummaryError: string | null;
}

// ==========================================
// EMPLOYEE REVIEW STORE INTERFACE
// ==========================================

interface EmployeeReviewStore extends EmployeeReviewDataState {
  // FETCH ACTIONS

  fetchMyReviews: (
    params?: EmployeeReviewQueryParams,
  ) => Promise<EmployeeReviewListResponse>;

  fetchApplicationReview: (
    applicationId: string,
  ) => Promise<EmployeeReview | null>;

  fetchEmployeeReviews: (
    employeeId: string,
    params?: EmployeeReviewQueryParams,
  ) => Promise<PublicEmployeeReviewListResponse>;

  fetchRatingSummary: (employeeId: string) => Promise<EmployeeRatingSummary>;

  // CREATE / UPDATE ACTIONS

  createReview: (
    payload: CreateEmployeeReviewPayload,
  ) => Promise<EmployeeReview>;

  updateReview: (
    id: string,
    payload: UpdateEmployeeReviewPayload,
  ) => Promise<EmployeeReview>;

  // STATE HELPERS

  getApplicationReview: (
    applicationId: string,
  ) => EmployeeReview | null | undefined;

  hasReviewedApplication: (applicationId: string) => boolean;

  clearApplicationReview: (applicationId: string) => void;

  clearEmployeeReviews: () => void;

  clearRatingSummary: () => void;

  clearError: () => void;

  resetStore: () => void;
}

// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

export function getEmployeeReviewErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }

    switch (error.response?.status) {
      case 400:
        return "Invalid review information";

      case 401:
        return "Please sign in to continue";

      case 403:
        return "You do not have permission to perform this action";

      case 404:
        return "Review or employee not found";

      case 409:
        return "You have already reviewed this application";

      case 429:
        return "Too many requests. Please try again later";

      default:
        return error.message || "Something went wrong";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong";
}

// ==========================================
// INITIAL STATE
// ==========================================

function createInitialState(): EmployeeReviewDataState {
  return {
    // CLIENT REVIEWS

    myReviews: [],

    myReviewsPagination: null,

    myReviewsQuery: null,

    // APPLICATION REVIEWS

    applicationReviews: {},

    applicationReviewLoading: {},

    applicationReviewErrors: {},

    // PUBLIC REVIEWS

    employeeReviews: [],

    employeeReviewsPagination: null,

    employeeReviewsQuery: {},

    selectedEmployeeId: null,

    // RATING SUMMARY

    ratingSummary: null,

    summaryEmployeeId: null,

    // LOADING

    loadingMyReviews: false,

    loadingEmployeeReviews: false,

    loadingRatingSummary: false,

    // SUBMISSION

    submitting: false,

    updatingReviewId: null,

    // ERRORS

    error: null,

    myReviewsError: null,

    employeeReviewsError: null,

    ratingSummaryError: null,
  };
}

// ==========================================
// SORT REVIEWS
// ==========================================

function sortReviews(reviews: EmployeeReview[]): EmployeeReview[] {
  return [...reviews].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
      b.id.localeCompare(a.id),
  );
}

// ==========================================
// EMPLOYEE REVIEW ZUSTAND STORE
// ==========================================

export const useEmployeeReviewStore = create<EmployeeReviewStore>(
  (set, get) => {
    // ======================================
    // REQUEST TRACKING
    // ======================================

    // Prevent stale requests from overwriting
    // newer data after navigation or reset.

    let storeVersion = 0;

    let myReviewsRequestId = 0;

    let employeeReviewsRequestId = 0;

    let ratingSummaryRequestId = 0;

    const applicationRequestIds = new Map<string, number>();

    // ======================================
    // SYNC CREATED OR UPDATED REVIEW
    // ======================================

    function syncReview(review: EmployeeReview) {
      // Invalidate older application requests.

      const requestId = applicationRequestIds.get(review.applicationId) ?? 0;

      applicationRequestIds.set(review.applicationId, requestId + 1);

      set((state) => ({
        // Update review cache for application.

        applicationReviews: {
          ...state.applicationReviews,

          [review.applicationId]: review,
        },

        applicationReviewLoading: {
          ...state.applicationReviewLoading,

          [review.applicationId]: false,
        },

        applicationReviewErrors: {
          ...state.applicationReviewErrors,

          [review.applicationId]: null,
        },

        // Update an existing review in the
        // currently loaded paginated list.

        myReviews: sortReviews(
          state.myReviews.map((item) =>
            item.id === review.id ? review : item,
          ),
        ),
      }));
    }

    // ======================================
    // REFRESH RELATED REVIEW DATA
    // ======================================

    async function refreshRelatedData(review: EmployeeReview) {
      const employeeId = review.application.employee.id;

      const state = get();

      const requests: Promise<unknown>[] = [];

      // Refresh client list if previously loaded.

      if (state.myReviewsQuery !== null) {
        requests.push(state.fetchMyReviews(state.myReviewsQuery));
      }

      // Refresh public reviews only if this
      // employee is currently selected.

      if (state.selectedEmployeeId === employeeId) {
        requests.push(
          state.fetchEmployeeReviews(employeeId, state.employeeReviewsQuery),
        );
      }

      // Refresh currently loaded rating summary.

      if (state.summaryEmployeeId === employeeId) {
        requests.push(state.fetchRatingSummary(employeeId));
      }

      // A failed refresh must not turn a
      // successful review submission into
      // a failed submission.

      await Promise.allSettled(requests);
    }

    return {
      ...createInitialState(),

      // ====================================
      // FETCH MY REVIEWS
      // ====================================

      fetchMyReviews: async (params = {}) => {
        const version = storeVersion;

        const requestId = ++myReviewsRequestId;

        set({
          loadingMyReviews: true,

          myReviewsError: null,

          myReviewsQuery: {
            ...params,
          },
        });

        try {
          const result = await employeeReviewApi.getMyReviews(params);

          if (version === storeVersion && requestId === myReviewsRequestId) {
            set({
              myReviews: sortReviews(result.items),

              myReviewsPagination: result.pagination,

              loadingMyReviews: false,
            });
          }

          return result;
        } catch (error) {
          if (version === storeVersion && requestId === myReviewsRequestId) {
            set({
              loadingMyReviews: false,

              myReviewsError: getEmployeeReviewErrorMessage(error),
            });
          }

          throw error;
        }
      },

      // ====================================
      // FETCH APPLICATION REVIEW
      // ====================================

      fetchApplicationReview: async (applicationId) => {
        const version = storeVersion;

        const requestId = (applicationRequestIds.get(applicationId) ?? 0) + 1;

        applicationRequestIds.set(applicationId, requestId);

        set((state) => ({
          applicationReviewLoading: {
            ...state.applicationReviewLoading,

            [applicationId]: true,
          },

          applicationReviewErrors: {
            ...state.applicationReviewErrors,

            [applicationId]: null,
          },
        }));

        try {
          const review =
            await employeeReviewApi.getApplicationReview(applicationId);

          if (
            version === storeVersion &&
            applicationRequestIds.get(applicationId) === requestId
          ) {
            set((state) => ({
              applicationReviews: {
                ...state.applicationReviews,

                [applicationId]: review,
              },

              applicationReviewLoading: {
                ...state.applicationReviewLoading,

                [applicationId]: false,
              },

              applicationReviewErrors: {
                ...state.applicationReviewErrors,

                [applicationId]: null,
              },
            }));
          }

          return review;
        } catch (error) {
          if (
            version === storeVersion &&
            applicationRequestIds.get(applicationId) === requestId
          ) {
            set((state) => ({
              applicationReviewLoading: {
                ...state.applicationReviewLoading,

                [applicationId]: false,
              },

              applicationReviewErrors: {
                ...state.applicationReviewErrors,

                [applicationId]: getEmployeeReviewErrorMessage(error),
              },
            }));
          }

          throw error;
        }
      },

      // ====================================
      // FETCH PUBLIC EMPLOYEE REVIEWS
      // ====================================

      fetchEmployeeReviews: async (employeeId, params = {}) => {
        const version = storeVersion;

        const requestId = ++employeeReviewsRequestId;

        set((state) => {
          const employeeChanged = state.selectedEmployeeId !== employeeId;

          return {
            selectedEmployeeId: employeeId,

            employeeReviewsQuery: {
              ...params,
            },

            loadingEmployeeReviews: true,

            employeeReviewsError: null,

            employeeReviews: employeeChanged ? [] : state.employeeReviews,

            employeeReviewsPagination: employeeChanged
              ? null
              : state.employeeReviewsPagination,
          };
        });

        try {
          const result = await employeeReviewApi.getEmployeeReviews(
            employeeId,
            params,
          );

          if (
            version === storeVersion &&
            requestId === employeeReviewsRequestId
          ) {
            set({
              employeeReviews: result.items,

              employeeReviewsPagination: result.pagination,

              loadingEmployeeReviews: false,
            });
          }

          return result;
        } catch (error) {
          if (
            version === storeVersion &&
            requestId === employeeReviewsRequestId
          ) {
            set({
              loadingEmployeeReviews: false,

              employeeReviewsError: getEmployeeReviewErrorMessage(error),
            });
          }

          throw error;
        }
      },

      // ====================================
      // FETCH EMPLOYEE RATING SUMMARY
      // ====================================

      fetchRatingSummary: async (employeeId) => {
        const version = storeVersion;

        const requestId = ++ratingSummaryRequestId;

        set((state) => ({
          summaryEmployeeId: employeeId,

          ratingSummary:
            state.summaryEmployeeId === employeeId ? state.ratingSummary : null,

          loadingRatingSummary: true,

          ratingSummaryError: null,
        }));

        try {
          const summary =
            await employeeReviewApi.getEmployeeReviewSummary(employeeId);

          if (
            version === storeVersion &&
            requestId === ratingSummaryRequestId
          ) {
            set({
              ratingSummary: summary,

              loadingRatingSummary: false,
            });
          }

          return summary;
        } catch (error) {
          if (
            version === storeVersion &&
            requestId === ratingSummaryRequestId
          ) {
            set({
              loadingRatingSummary: false,

              ratingSummaryError: getEmployeeReviewErrorMessage(error),
            });
          }

          throw error;
        }
      },

      // ====================================
      // CREATE EMPLOYEE REVIEW
      // ====================================

      createReview: async (payload) => {
        if (get().submitting) {
          throw new Error("A review submission is already in progress");
        }

        const existingReview = get().applicationReviews[payload.applicationId];

        if (existingReview) {
          const message = "You have already reviewed this application";

          set({
            error: message,
          });

          throw new Error(message);
        }

        const version = storeVersion;

        set({
          submitting: true,

          updatingReviewId: null,

          error: null,
        });

        try {
          const review = await employeeReviewApi.createReview(payload);

          if (version === storeVersion) {
            syncReview(review);

            await refreshRelatedData(review);
          }

          return review;
        } catch (error) {
          if (version === storeVersion) {
            set({
              error: getEmployeeReviewErrorMessage(error),
            });
          }

          throw error;
        } finally {
          if (version === storeVersion) {
            set({
              submitting: false,

              updatingReviewId: null,
            });
          }
        }
      },

      // ====================================
      // UPDATE EMPLOYEE REVIEW
      // ====================================

      updateReview: async (id, payload) => {
        if (get().submitting) {
          throw new Error("A review submission is already in progress");
        }

        const version = storeVersion;

        set({
          submitting: true,

          updatingReviewId: id,

          error: null,
        });

        try {
          const review = await employeeReviewApi.updateReview(id, payload);

          if (version === storeVersion) {
            syncReview(review);

            await refreshRelatedData(review);
          }

          return review;
        } catch (error) {
          if (version === storeVersion) {
            set({
              error: getEmployeeReviewErrorMessage(error),
            });
          }

          throw error;
        } finally {
          if (version === storeVersion) {
            set({
              submitting: false,

              updatingReviewId: null,
            });
          }
        }
      },

      // ====================================
      // GET CACHED APPLICATION REVIEW
      // ====================================

      getApplicationReview: (applicationId) => {
        return get().applicationReviews[applicationId];
      },

      // ====================================
      // CHECK IF APPLICATION IS REVIEWED
      // ====================================

      hasReviewedApplication: (applicationId) => {
        return Boolean(get().applicationReviews[applicationId]);
      },

      // ====================================
      // CLEAR APPLICATION REVIEW CACHE
      // ====================================

      clearApplicationReview: (applicationId) => {
        const requestId = applicationRequestIds.get(applicationId) ?? 0;

        // Invalidate pending application request.

        applicationRequestIds.set(applicationId, requestId + 1);

        set((state) => {
          const applicationReviews = {
            ...state.applicationReviews,
          };

          const applicationReviewLoading = {
            ...state.applicationReviewLoading,
          };

          const applicationReviewErrors = {
            ...state.applicationReviewErrors,
          };

          delete applicationReviews[applicationId];

          delete applicationReviewLoading[applicationId];

          delete applicationReviewErrors[applicationId];

          return {
            applicationReviews,

            applicationReviewLoading,

            applicationReviewErrors,
          };
        });
      },

      // ====================================
      // CLEAR PUBLIC EMPLOYEE REVIEWS
      // ====================================

      clearEmployeeReviews: () => {
        employeeReviewsRequestId++;

        set({
          employeeReviews: [],

          employeeReviewsPagination: null,

          employeeReviewsQuery: {},

          selectedEmployeeId: null,

          employeeReviewsError: null,

          loadingEmployeeReviews: false,
        });
      },

      // ====================================
      // CLEAR RATING SUMMARY
      // ====================================

      clearRatingSummary: () => {
        ratingSummaryRequestId++;

        set({
          ratingSummary: null,

          summaryEmployeeId: null,

          ratingSummaryError: null,

          loadingRatingSummary: false,
        });
      },

      // ====================================
      // CLEAR ERRORS
      // ====================================

      clearError: () => {
        set({
          error: null,

          myReviewsError: null,

          employeeReviewsError: null,

          ratingSummaryError: null,

          applicationReviewErrors: {},
        });
      },

      // ====================================
      // RESET STORE
      // ====================================

      resetStore: () => {
        // Invalidate all older API requests.

        storeVersion++;

        myReviewsRequestId = 0;

        employeeReviewsRequestId = 0;

        ratingSummaryRequestId = 0;

        applicationRequestIds.clear();

        set(createInitialState());
      },
    };
  },
);

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default useEmployeeReviewStore;
