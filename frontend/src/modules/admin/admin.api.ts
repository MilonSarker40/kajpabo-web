import apiClient from "@/lib/axios";

import type {
  AdminDashboardStats,
  AdminUser,
  UserListParams,
  UserListResponse,
  UpdateUserStatusPayload,
  PendingJob,
  PendingProject,
  ReviewPayload,
  ReportListParams,
  ReportListResponse,
  ReviewReportPayload,
  AuditLogParams,
  AuditLogResponse,
  AdminSkillService,
  SkillServiceListParams,
  SkillServiceListResponse,
} from "./admin.types";

const ADMIN_ENDPOINTS = {
  DASHBOARD: "/admin/dashboard",

  // JOB MODERATION
  PENDING_JOBS: "/admin/jobs/pending",
  REVIEW_JOB: (id: string) => `/admin/jobs/${id}/review`,

  // PROJECT MODERATION
  PENDING_PROJECTS: "/admin/projects/pending",
  REVIEW_PROJECT: (id: string) => `/admin/projects/${id}/review`,

  // USER MANAGEMENT
  USERS: "/admin/users",
  UPDATE_USER_STATUS: (id: string) => `/admin/users/${id}/status`,

  // REPORT MANAGEMENT
  REPORTS: "/admin/reports",
  REVIEW_REPORT: (id: string) => `/admin/reports/${id}/review`,

  // AUDIT LOGS
  AUDIT_LOGS: "/admin/audit-logs",

  // SKILL SERVICE MODERATION
  SKILL_SERVICES: "/admin/skill-services",
  PENDING_SKILL_SERVICES: "/admin/skill-services/pending",
  REVIEW_SKILL_SERVICE: (id: string) => `/admin/skill-services/${id}/review`,
};

export const adminApi = {
  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  async getDashboardStats(): Promise<AdminDashboardStats> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.DASHBOARD);

    return response.data.data;
  },

  // ==========================================
  // PENDING JOBS
  // ==========================================

  async getPendingJobs(): Promise<PendingJob[]> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.PENDING_JOBS);

    return response.data.data;
  },

  // ==========================================
  // REVIEW JOB
  // ==========================================

  async reviewJob(id: string, payload: ReviewPayload): Promise<PendingJob> {
    const response = await apiClient.patch(
      ADMIN_ENDPOINTS.REVIEW_JOB(id),
      payload,
    );

    return response.data.data;
  },

  // ==========================================
  // PENDING PROJECTS
  // ==========================================

  async getPendingProjects(): Promise<PendingProject[]> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.PENDING_PROJECTS);

    return response.data.data;
  },

  // ==========================================
  // REVIEW PROJECT
  // ==========================================

  async reviewProject(
    id: string,
    payload: ReviewPayload,
  ): Promise<PendingProject> {
    const response = await apiClient.patch(
      ADMIN_ENDPOINTS.REVIEW_PROJECT(id),
      payload,
    );

    return response.data.data;
  },

  // ==========================================
  // USER MANAGEMENT
  // ==========================================

  async getUsers(params: UserListParams = {}): Promise<UserListResponse> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.USERS, {
      params,
    });

    return response.data.data;
  },

  // ==========================================
  // UPDATE USER STATUS
  // ==========================================

  async updateUserStatus(
    id: string,
    payload: UpdateUserStatusPayload,
  ): Promise<AdminUser> {
    const response = await apiClient.patch(
      ADMIN_ENDPOINTS.UPDATE_USER_STATUS(id),
      payload,
    );

    return response.data.data;
  },

  // ==========================================
  // REPORT MANAGEMENT
  // ==========================================

  async getReports(params: ReportListParams = {}): Promise<ReportListResponse> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.REPORTS, {
      params,
    });

    return response.data.data;
  },

  // ==========================================
  // REVIEW REPORT
  // ==========================================

  async reviewReport(id: string, payload: ReviewReportPayload) {
    const response = await apiClient.patch(
      ADMIN_ENDPOINTS.REVIEW_REPORT(id),
      payload,
    );

    return response.data.data;
  },

  // ==========================================
  // AUDIT LOGS
  // ==========================================

  async getAuditLogs(params: AuditLogParams = {}): Promise<AuditLogResponse> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.AUDIT_LOGS, {
      params,
    });

    return response.data.data;
  },

  // ==========================================
  // ALL SKILL SERVICES
  // ==========================================

  async getSkillServices(
    params: SkillServiceListParams = {},
  ): Promise<SkillServiceListResponse> {
    const response = await apiClient.get(ADMIN_ENDPOINTS.SKILL_SERVICES, {
      params,
    });

    return response.data.data;
  },

  // ==========================================
  // PENDING SKILL SERVICES
  // ==========================================

  async getPendingSkillServices(): Promise<AdminSkillService[]> {
    const response = await apiClient.get(
      ADMIN_ENDPOINTS.PENDING_SKILL_SERVICES,
    );

    return response.data.data;
  },

  // ==========================================
  // REVIEW SKILL SERVICE
  // ==========================================

  async reviewSkillService(
    id: string,
    payload: ReviewPayload,
  ): Promise<AdminSkillService> {
    const response = await apiClient.patch(
      ADMIN_ENDPOINTS.REVIEW_SKILL_SERVICE(id),
      payload,
    );

    return response.data.data;
  },
};

export default adminApi;
