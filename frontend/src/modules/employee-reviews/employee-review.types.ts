import type { ApplicationStatus } from "@/modules/applications/application.types";

// ==========================================
// RATING VALUE
// ==========================================

export type RatingValue = 1 | 2 | 3 | 4 | 5;

// ==========================================
// RATING FORM VALUE
// 0 = NO RATING SELECTED
// ==========================================

export type RatingFormValue = 0 | RatingValue;

// ==========================================
// EMPLOYEE INFORMATION
// ==========================================

export interface ReviewEmployee {
  id: string;
  name: string;
  avatarUrl: string | null;
}

// ==========================================
// REVIEWER INFORMATION
// PUBLIC SAFE DATA
// ==========================================

export interface EmployeeReviewer {
  name: string;
  avatarUrl: string | null;
}

// ==========================================
// REVIEW JOB INFORMATION
// ==========================================

export interface ReviewJob {
  id: string;
  title: string;
}

// ==========================================
// REVIEW APPLICATION INFORMATION
// CLIENT ONLY
// ==========================================

export interface ReviewApplication {
  id: string;

  status: ApplicationStatus;

  employee: ReviewEmployee;

  job: ReviewJob;
}

// ==========================================
// EMPLOYEE REVIEW MODEL
// PRIVATE - CLIENT ONLY
// ==========================================

export interface EmployeeReview {
  id: string;

  applicationId: string;

  rating: RatingValue;

  comment: string | null;

  createdAt: string;
  updatedAt: string;

  application: ReviewApplication;
}

// ==========================================
// PUBLIC EMPLOYEE REVIEW MODEL
// ==========================================

export interface PublicEmployeeReview {
  id: string;

  rating: RatingValue;

  comment: string | null;

  createdAt: string;
  updatedAt: string;

  reviewer: EmployeeReviewer;
}

// ==========================================
// RATING DISTRIBUTION
// NUMBER OF REVIEWS PER STAR
// ==========================================

export type RatingDistribution = Record<RatingValue, number>;

// ==========================================
// RATING PERCENTAGES
// PERCENTAGE PER STAR
// ==========================================

export type RatingPercentages = Record<RatingValue, number>;

// ==========================================
// EMPLOYEE RATING SUMMARY
// ==========================================

export interface EmployeeRatingSummary {
  employee: ReviewEmployee;

  averageRating: number;

  totalReviews: number;

  ratingDistribution: RatingDistribution;

  ratingPercentages: RatingPercentages;

  hasReviews: boolean;
}

// ==========================================
// CREATE EMPLOYEE REVIEW PAYLOAD
// ==========================================

export interface CreateEmployeeReviewPayload {
  applicationId: string;

  rating: RatingValue;

  comment?: string | null;
}

// ==========================================
// UPDATE EMPLOYEE REVIEW PAYLOAD
// ==========================================

export interface UpdateEmployeeReviewPayload {
  rating?: RatingValue;

  comment?: string | null;
}

// ==========================================
// EMPLOYEE REVIEW FORM DATA
// ==========================================

export interface EmployeeReviewFormData {
  rating: RatingFormValue;

  comment: string;
}

// ==========================================
// EMPLOYEE REVIEW FORM ERRORS
// ==========================================

export interface EmployeeReviewFormErrors {
  rating?: string;

  comment?: string;

  general?: string;
}

// ==========================================
// EMPLOYEE REVIEW MODE
// ==========================================

export type EmployeeReviewMode = "create" | "edit";

// ==========================================
// REVIEW QUERY PARAMETERS
// ==========================================

export interface EmployeeReviewQueryParams {
  page?: number;

  limit?: number;
}

// ==========================================
// REVIEW PAGINATION
// ==========================================

export interface EmployeeReviewPagination {
  page: number;

  limit: number;

  total: number;

  totalPages: number;

  hasNextPage: boolean;

  hasPreviousPage: boolean;
}

// ==========================================
// CLIENT REVIEW LIST RESPONSE
// ==========================================

export interface EmployeeReviewListResponse {
  items: EmployeeReview[];

  pagination: EmployeeReviewPagination;
}

// ==========================================
// PUBLIC REVIEW LIST RESPONSE
// ==========================================

export interface PublicEmployeeReviewListResponse {
  items: PublicEmployeeReview[];

  pagination: EmployeeReviewPagination;
}

// ==========================================
// GENERIC API RESPONSE
// ==========================================

export interface EmployeeReviewApiResponse<T> {
  success: boolean;

  message: string;

  data: T;
}

// ==========================================
// CREATE REVIEW API RESPONSE
// ==========================================

export type CreateEmployeeReviewResponse =
  EmployeeReviewApiResponse<EmployeeReview>;

// ==========================================
// UPDATE REVIEW API RESPONSE
// ==========================================

export type UpdateEmployeeReviewResponse =
  EmployeeReviewApiResponse<EmployeeReview>;

// ==========================================
// GET APPLICATION REVIEW RESPONSE
// ==========================================

export type ApplicationEmployeeReviewResponse =
  EmployeeReviewApiResponse<EmployeeReview | null>;

// ==========================================
// GET MY REVIEWS API RESPONSE
// ==========================================

export type MyEmployeeReviewsResponse =
  EmployeeReviewApiResponse<EmployeeReviewListResponse>;

// ==========================================
// GET PUBLIC REVIEWS API RESPONSE
// ==========================================

export type PublicEmployeeReviewsResponse =
  EmployeeReviewApiResponse<PublicEmployeeReviewListResponse>;

// ==========================================
// GET RATING SUMMARY API RESPONSE
// ==========================================

export type EmployeeRatingSummaryResponse =
  EmployeeReviewApiResponse<EmployeeRatingSummary>;

// ==========================================
// REVIEW MODAL STATE
// ==========================================

export interface EmployeeReviewModalState {
  isOpen: boolean;

  mode: EmployeeReviewMode;

  applicationId: string | null;

  employee: ReviewEmployee | null;

  jobTitle: string;

  review: EmployeeReview | null;
}

// ==========================================
// RATING OPTION
// ==========================================

export interface RatingOption {
  value: RatingValue;

  label: string;

  description: string;
}
