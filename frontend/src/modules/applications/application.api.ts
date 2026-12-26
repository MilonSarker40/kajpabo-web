import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type {
  Application,
  ApplicationDraft,
  ApplicationApiResponse,
  ApplicationResumeUploadResponse,
  CreateApplicationPayload,
  SaveApplicationDraftPayload,
  UpdateApplicationStatusPayload,
  UpdatableApplicationStatus,
} from "./application.types";

// ==========================================
// APPLICATION API
// ==========================================

export const applicationApi = {
  // ========================================
  // EMPLOYEE: CREATE APPLICATION
  // POST /applications
  // ========================================

  async createApplication(
    payload: CreateApplicationPayload,
  ): Promise<Application> {
    const response = await apiClient.post<ApplicationApiResponse<Application>>(
      API_ENDPOINTS.APPLICATIONS.CREATE,
      payload,
    );

    return response.data.data;
  },

  // ========================================
  // EMPLOYEE: GET MY APPLICATIONS
  // GET /applications/mine/list
  // ========================================

  async getMyApplications(): Promise<Application[]> {
    const response = await apiClient.get<ApplicationApiResponse<Application[]>>(
      API_ENDPOINTS.APPLICATIONS.MINE,
    );

    return response.data.data;
  },

  // ========================================
  // CLIENT: GET JOB APPLICANTS
  // GET /applications/job/:jobId
  // ========================================

  async getJobApplicants(jobId: string): Promise<Application[]> {
    const response = await apiClient.get<ApplicationApiResponse<Application[]>>(
      API_ENDPOINTS.APPLICATIONS.JOB_APPLICANTS(jobId),
    );

    return response.data.data;
  },

  // ========================================
  // CLIENT: UPDATE APPLICATION STATUS
  // PATCH /applications/:id/status
  // ========================================

  async updateApplicationStatus(
    id: string,
    status: UpdatableApplicationStatus,
  ): Promise<Application> {
    const payload: UpdateApplicationStatusPayload = {
      status,
    };

    const response = await apiClient.patch<ApplicationApiResponse<Application>>(
      API_ENDPOINTS.APPLICATIONS.UPDATE_STATUS(id),
      payload,
    );

    return response.data.data;
  },

  // ========================================
  // EMPLOYEE: WITHDRAW APPLICATION
  // POST /applications/:id/withdraw
  // ========================================

  async withdrawApplication(id: string): Promise<Application> {
    const response = await apiClient.post<ApplicationApiResponse<Application>>(
      API_ENDPOINTS.APPLICATIONS.WITHDRAW(id),
    );

    return response.data.data;
  },

  // ========================================
  // EMPLOYEE: GET APPLICATION DRAFT
  // GET /applications/draft/:jobId
  // ========================================

  async getDraft(jobId: string): Promise<ApplicationDraft | null> {
    const response = await apiClient.get<
      ApplicationApiResponse<ApplicationDraft | null>
    >(API_ENDPOINTS.APPLICATIONS.DRAFT(jobId));

    return response.data.data ?? null;
  },

  // ========================================
  // EMPLOYEE: SAVE APPLICATION DRAFT
  // PUT /applications/draft/:jobId
  // ========================================

  async saveDraft(
    jobId: string,
    payload: SaveApplicationDraftPayload,
  ): Promise<ApplicationDraft> {
    const response = await apiClient.put<
      ApplicationApiResponse<ApplicationDraft>
    >(API_ENDPOINTS.APPLICATIONS.DRAFT(jobId), payload);

    return response.data.data;
  },

  // ========================================
  // EMPLOYEE: DELETE APPLICATION DRAFT
  // DELETE /applications/draft/:jobId
  // ========================================

  async deleteDraft(jobId: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.APPLICATIONS.DRAFT(jobId));
  },

  // ========================================
  // EMPLOYEE: UPLOAD APPLICATION RESUME
  // POST /applications/resume-upload
  // ========================================

  async uploadApplicationResume(
    file: File,
  ): Promise<ApplicationResumeUploadResponse> {
    const formData = new FormData();

    formData.append("resume", file);

    const response = await apiClient.post<
      ApplicationApiResponse<ApplicationResumeUploadResponse>
    >(API_ENDPOINTS.APPLICATIONS.RESUME_UPLOAD, formData);

    return response.data.data;
  },
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default applicationApi;
