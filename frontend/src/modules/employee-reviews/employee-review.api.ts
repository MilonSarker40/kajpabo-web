import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type {
  EmployeeReview,
  EmployeeRatingSummary,
  CreateEmployeeReviewPayload,
  UpdateEmployeeReviewPayload,
  EmployeeReviewQueryParams,
  EmployeeReviewListResponse,
  PublicEmployeeReviewListResponse,
  EmployeeReviewApiResponse,
} from "./employee-review.types";

// ==========================================
// API RESPONSE HELPER
// ==========================================

function extractData<T>(response: { data: EmployeeReviewApiResponse<T> }): T {
  const result = response.data;

  if (!result || result.success !== true || result.data === undefined) {
    throw new Error(result?.message || "Invalid server response");
  }

  return result.data;
}

// ==========================================
// EMPLOYEE REVIEW API
// ==========================================

export const employeeReviewApi = {
  // ========================================
  // CREATE EMPLOYEE REVIEW
  // POST /employee-reviews
  // ACCESS: CLIENT ONLY
  // ========================================

  async createReview(
    payload: CreateEmployeeReviewPayload,
  ): Promise<EmployeeReview> {
    const response = await apiClient.post<
      EmployeeReviewApiResponse<EmployeeReview>
    >(API_ENDPOINTS.EMPLOYEE_REVIEWS.CREATE, payload);

    return extractData(response);
  },

  // ========================================
  // UPDATE EMPLOYEE REVIEW
  // PATCH /employee-reviews/:id
  // ACCESS: REVIEW OWNER ONLY
  // ========================================

  async updateReview(
    id: string,
    payload: UpdateEmployeeReviewPayload,
  ): Promise<EmployeeReview> {
    const response = await apiClient.patch<
      EmployeeReviewApiResponse<EmployeeReview>
    >(API_ENDPOINTS.EMPLOYEE_REVIEWS.UPDATE(id), payload);

    return extractData(response);
  },

  // ========================================
  // GET MY REVIEWS
  // GET /employee-reviews/mine
  // ACCESS: CLIENT ONLY
  // ========================================

  async getMyReviews(
    params: EmployeeReviewQueryParams = {},
  ): Promise<EmployeeReviewListResponse> {
    const response = await apiClient.get<
      EmployeeReviewApiResponse<EmployeeReviewListResponse>
    >(API_ENDPOINTS.EMPLOYEE_REVIEWS.MINE, {
      params,
    });

    return extractData(response);
  },

  // ========================================
  // GET REVIEW BY APPLICATION ID
  // GET /employee-reviews/application/:applicationId
  // ACCESS: JOB OWNER ONLY
  // ========================================

  async getApplicationReview(
    applicationId: string,
  ): Promise<EmployeeReview | null> {
    const response = await apiClient.get<
      EmployeeReviewApiResponse<EmployeeReview | null>
    >(API_ENDPOINTS.EMPLOYEE_REVIEWS.APPLICATION(applicationId));

    return extractData(response);
  },

  // ========================================
  // GET PUBLIC EMPLOYEE REVIEWS
  // GET /employee-reviews/employee/:employeeId
  // ACCESS: PUBLIC
  // ========================================

  async getEmployeeReviews(
    employeeId: string,
    params: EmployeeReviewQueryParams = {},
  ): Promise<PublicEmployeeReviewListResponse> {
    const response = await apiClient.get<
      EmployeeReviewApiResponse<PublicEmployeeReviewListResponse>
    >(API_ENDPOINTS.EMPLOYEE_REVIEWS.EMPLOYEE(employeeId), {
      params,
    });

    return extractData(response);
  },

  // ========================================
  // GET EMPLOYEE RATING SUMMARY
  // GET /employee-reviews/employee/:employeeId/summary
  // ACCESS: PUBLIC
  // ========================================

  async getEmployeeReviewSummary(
    employeeId: string,
  ): Promise<EmployeeRatingSummary> {
    const response = await apiClient.get<
      EmployeeReviewApiResponse<EmployeeRatingSummary>
    >(API_ENDPOINTS.EMPLOYEE_REVIEWS.SUMMARY(employeeId));

    return extractData(response);
  },
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default employeeReviewApi;
