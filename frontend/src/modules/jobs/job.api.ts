import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";
import { parseEmploymentType } from "./job.constants";
import type {
  Job,
  CreateJobPayload,
  UpdateJobPayload,
  JobSearchParams,
  JobListResponse,
  JobApiResponse,
  CreateJobPostingDraftPayload,
  SaveJobPostingStepPayload,
} from "./job.types";

// ==========================================
// JOB REQUEST OPTIONS
// ==========================================

// Optional cancellation support for
// read-only API requests.

export interface JobRequestOptions {
  signal?: AbortSignal;
}

// ==========================================
// API RESPONSE HANDLER
// ==========================================

function getResponseData<T>(response: JobApiResponse<T>): T {
  // Validate response structure.

  if (!response || typeof response !== "object") {
    throw new Error("Invalid server response.");
  }

  // Validate success response.

  if (response.success !== true) {
    throw new Error(
      typeof response.message === "string" && response.message.trim()
        ? response.message
        : "The request could not be completed.",
    );
  }

  // Ensure the response contains data.

  if (response.data === undefined || response.data === null) {
    throw new Error("No data received from the server.");
  }

  return response.data;
}

// ==========================================
// VALIDATE JOB RESPONSE
// ==========================================

function isJobResponse(value: unknown): value is Pick<Job, "id"> {
  if (!value || typeof value !== "object") {
    return false;
  }

  return (
    "id" in value && typeof value.id === "string" && value.id.trim().length > 0
  );
}

// ==========================================
// GET SINGLE JOB RESPONSE
// ==========================================

function getJobResponse(response: JobApiResponse<Job>): Job {
  const job = getResponseData(response);

  if (!isJobResponse(job)) {
    throw new Error("Invalid job response received.");
  }

  return job;
}

// ==========================================
// GET JOB ARRAY RESPONSE
// ==========================================

function getJobArrayResponse(response: JobApiResponse<Job[]>): Job[] {
  const jobs = getResponseData(response);

  if (!Array.isArray(jobs) || !jobs.every(isJobResponse)) {
    throw new Error("Invalid job list received.");
  }

  return jobs;
}

// ==========================================
// VALIDATE PAGINATION VALUE
// ==========================================

function isValidPaginationNumber(
  value: unknown,
  minimum: number,
): value is number {
  return (
    typeof value === "number" && Number.isSafeInteger(value) && value >= minimum
  );
}

// ==========================================
// GET PAGINATED JOB RESPONSE
// ==========================================

function getJobListResponse(
  response: JobApiResponse<JobListResponse>,
): JobListResponse {
  const data = getResponseData(response);

  // Validate jobs.

  if (!Array.isArray(data.items) || !data.items.every(isJobResponse)) {
    throw new Error("Invalid job items received.");
  }

  // Validate pagination information.

  const pagination = data.pagination;

  if (
    !pagination ||
    !isValidPaginationNumber(pagination.page, 1) ||
    !isValidPaginationNumber(pagination.limit, 1) ||
    !isValidPaginationNumber(pagination.total, 0) ||
    !isValidPaginationNumber(pagination.totalPages, 0)
  ) {
    throw new Error("Invalid job pagination information.");
  }

  return data;
}

// ==========================================
// NORMALIZE OPTIONAL TEXT
// ==========================================

function normalizeOptionalText(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();

  return normalized || undefined;
}

// ==========================================
// NORMALIZE JOB SEARCH PARAMETERS
// ==========================================

export function normalizeJobSearchParams(
  params: JobSearchParams = {},
): JobSearchParams {
  const normalized: JobSearchParams = {};

  // ========================================
  // SEARCH KEYWORD
  // ========================================

  const q = normalizeOptionalText(params.q);

  if (q) {
    normalized.q = q;
  }

  // ========================================
  // CATEGORY FILTER
  // ========================================

  const category = normalizeOptionalText(params.category);

  if (category) {
    normalized.category = category;
  }

  // ========================================
  // DISTRICT FILTER
  // ========================================

  const district = normalizeOptionalText(params.district);

  if (district) {
    normalized.district = district;
  }

  // ========================================
  // EMPLOYMENT TYPE FILTER
  // ========================================

  const employmentType = parseEmploymentType(params.employmentType);

  if (employmentType) {
    normalized.employmentType = employmentType;
  }

  // ========================================
  // PAGE NUMBER
  // ========================================

  if (isValidPaginationNumber(params.page, 1)) {
    normalized.page = params.page;
  }

  // ========================================
  // PAGE SIZE
  // ========================================

  if (isValidPaginationNumber(params.limit, 1)) {
    normalized.limit = params.limit;
  }

  return normalized;
}

// ==========================================
// ENCODE JOB IDENTIFIER
// ==========================================

// Supports both a job ID and a job slug.
//
// Encoding ensures the identifier remains
// a single URL path segment.

function encodeJobIdentifier(id: string): string {
  if (typeof id !== "string") {
    throw new Error("Invalid job identifier.");
  }

  const normalized = id.trim();

  if (!normalized || normalized === "." || normalized === "..") {
    throw new Error("Job identifier is required.");
  }

  return encodeURIComponent(normalized);
}

// ==========================================
// JOB API
// ==========================================

export const jobApi = {
  // ========================================
  // PUBLIC: GET ALL PUBLISHED JOBS
  // GET /api/v1/jobs
  // ========================================

  async getJobs(
    params: JobSearchParams = {},
    options: JobRequestOptions = {},
  ): Promise<JobListResponse> {
    const queryParams = normalizeJobSearchParams(params);

    const response = await apiClient.get<JobApiResponse<JobListResponse>>(
      API_ENDPOINTS.JOBS.LIST,
      {
        params: queryParams,

        signal: options.signal,
      },
    );

    return getJobListResponse(response.data);
  },

  // ========================================
  // PUBLIC: GET SINGLE JOB DETAILS
  // GET /api/v1/jobs/:id
  //
  // Supports job ID or slug.
  // ========================================

  async getJob(id: string, options: JobRequestOptions = {}): Promise<Job> {
    const identifier = encodeJobIdentifier(id);

    const response = await apiClient.get<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.DETAILS(identifier),
      {
        signal: options.signal,
      },
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // CLIENT: GET MY JOBS
  // GET /api/v1/jobs/mine/list
  // ========================================

  async getMyJobs(options: JobRequestOptions = {}): Promise<Job[]> {
    const response = await apiClient.get<JobApiResponse<Job[]>>(
      API_ENDPOINTS.JOBS.MINE,
      {
        signal: options.signal,
      },
    );

    return getJobArrayResponse(response.data);
  },

  // ========================================
  // CLIENT: CREATE NEW JOB
  // POST /api/v1/jobs
  // ========================================

  async createJob(payload: CreateJobPayload): Promise<Job> {
    const response = await apiClient.post<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.CREATE,
      payload,
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // CLIENT: UPDATE EXISTING JOB
  // PATCH /api/v1/jobs/:id
  // ========================================

  async updateJob(id: string, payload: UpdateJobPayload): Promise<Job> {
    const identifier = encodeJobIdentifier(id);

    const response = await apiClient.patch<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.UPDATE(identifier),
      payload,
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // MULTI-STEP JOB POSTING
  // STEP 1: CREATE JOB DRAFT
  // POST /api/v1/jobs/drafts
  // ========================================

  async createJobPostingDraft(
    payload: CreateJobPostingDraftPayload,
  ): Promise<Job> {
    const response = await apiClient.post<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.CREATE_DRAFT,
      payload,
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // GET EXISTING JOB POSTING DRAFT
  // GET /api/v1/jobs/drafts/:id
  // ========================================

  async getJobPostingDraft(
    id: string,
    options: JobRequestOptions = {},
  ): Promise<Job> {
    const identifier = encodeJobIdentifier(id);

    const response = await apiClient.get<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.GET_DRAFT(identifier),
      {
        signal: options.signal,
      },
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // SAVE / UPDATE JOB POSTING STEP
  // PATCH /api/v1/jobs/drafts/:id/step
  //
  // Step 1: Basic Information
  // Step 2: Education & Experience
  // Step 3: Salary & Deadline
  // Step 4: Skills, Requirements & Benefits
  // ========================================

  async saveJobPostingStep(
    id: string,
    payload: SaveJobPostingStepPayload,
  ): Promise<Job> {
    const identifier = encodeJobIdentifier(id);

    const response = await apiClient.patch<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.SAVE_DRAFT_STEP(identifier),
      payload,
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // STEP 5: SUBMIT JOB FOR ADMIN REVIEW
  // POST /api/v1/jobs/:id/submit
  // ========================================

  async submitJob(id: string): Promise<Job> {
    const identifier = encodeJobIdentifier(id);

    const response = await apiClient.post<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.SUBMIT(identifier),
    );

    return getJobResponse(response.data);
  },

  // ========================================
  // CLIENT: CLOSE JOB
  // POST /api/v1/jobs/:id/close
  // ========================================

  async closeJob(id: string): Promise<Job> {
    const identifier = encodeJobIdentifier(id);

    const response = await apiClient.post<JobApiResponse<Job>>(
      API_ENDPOINTS.JOBS.CLOSE(identifier),
    );

    return getJobResponse(response.data);
  },
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default jobApi;
