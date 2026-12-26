import { create } from "zustand";
import axios from "axios";

import { adminApi } from "./admin.api";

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
  AdminReport,
  AdminSkillService,
  SkillServiceListParams,
  SkillServiceListResponse,
} from "./admin.types";

// ==========================================
// ADMIN STATE
// ==========================================

interface AdminState {
  dashboardStats: AdminDashboardStats | null;

  users: AdminUser[];
  userPagination: UserListResponse["pagination"] | null;

  pendingJobs: PendingJob[];
  pendingProjects: PendingProject[];

  reports: AdminReport[];
  reportPagination: ReportListResponse["pagination"] | null;

  auditLogs: AuditLogResponse["items"];
  auditPagination: AuditLogResponse["pagination"] | null;

  // SKILL SERVICE MODERATION
  skillServices: AdminSkillService[];
  skillServicePagination: SkillServiceListResponse["pagination"] | null;
  pendingSkillServices: AdminSkillService[];

  loading: boolean;
  updating: boolean;
  error: string | null;

  fetchDashboardStats: () => Promise<void>;

  fetchUsers: (params?: UserListParams) => Promise<void>;
  updateUserStatus: (
    id: string,
    payload: UpdateUserStatusPayload,
  ) => Promise<void>;

  fetchPendingJobs: () => Promise<void>;
  reviewJob: (id: string, payload: ReviewPayload) => Promise<void>;

  fetchPendingProjects: () => Promise<void>;
  reviewProject: (id: string, payload: ReviewPayload) => Promise<void>;

  fetchReports: (params?: ReportListParams) => Promise<void>;
  reviewReport: (id: string, payload: ReviewReportPayload) => Promise<void>;

  fetchAuditLogs: (params?: AuditLogParams) => Promise<void>;

  // SKILL SERVICE ACTIONS
  fetchSkillServices: (params?: SkillServiceListParams) => Promise<void>;
  fetchPendingSkillServices: () => Promise<void>;
  reviewSkillService: (id: string, payload: ReviewPayload) => Promise<void>;

  clearAdminState: () => void;
}

// ==========================================
// INITIAL STATE
// ==========================================

const initialState = {
  dashboardStats: null,

  users: [],
  userPagination: null,

  pendingJobs: [],
  pendingProjects: [],

  reports: [],
  reportPagination: null,

  auditLogs: [],
  auditPagination: null,

  skillServices: [],
  skillServicePagination: null,
  pendingSkillServices: [],

  loading: false,
  updating: false,
  error: null,
};

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message || error.message || "Something went wrong."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

// ==========================================
// ZUSTAND STORE
// ==========================================

export const useAdminStore = create<AdminState>((set) => ({
  ...initialState,

  // ========================================
  // DASHBOARD STATISTICS
  // ========================================

  fetchDashboardStats: async () => {
    set({ loading: true, error: null });

    try {
      const dashboardStats = await adminApi.getDashboardStats();

      set({
        dashboardStats,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // USERS
  // ========================================

  fetchUsers: async (params = {}) => {
    set({ loading: true, error: null });

    try {
      const result = await adminApi.getUsers(params);

      set({
        users: result.items,
        userPagination: result.pagination,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // UPDATE USER STATUS
  // ========================================

  updateUserStatus: async (id, payload) => {
    set({ updating: true, error: null });

    try {
      const updatedUser = await adminApi.updateUserStatus(id, payload);

      set((state) => ({
        users: state.users.map((user) =>
          user.id === id ? { ...user, ...updatedUser } : user,
        ),
        updating: false,
      }));
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // PENDING JOBS
  // ========================================

  fetchPendingJobs: async () => {
    set({ loading: true, error: null });

    try {
      const pendingJobs = await adminApi.getPendingJobs();

      set({
        pendingJobs,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // REVIEW JOB
  // ========================================

  reviewJob: async (id, payload) => {
    set({ updating: true, error: null });

    try {
      await adminApi.reviewJob(id, payload);

      set((state) => ({
        pendingJobs: state.pendingJobs.filter((job) => job.id !== id),
        updating: false,
      }));
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // PENDING PROJECTS
  // ========================================

  fetchPendingProjects: async () => {
    set({ loading: true, error: null });

    try {
      const pendingProjects = await adminApi.getPendingProjects();

      set({
        pendingProjects,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // REVIEW PROJECT
  // ========================================

  reviewProject: async (id, payload) => {
    set({ updating: true, error: null });

    try {
      await adminApi.reviewProject(id, payload);

      set((state) => ({
        pendingProjects: state.pendingProjects.filter(
          (project) => project.id !== id,
        ),
        updating: false,
      }));
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // REPORTS
  // ========================================

  fetchReports: async (params = {}) => {
    set({ loading: true, error: null });

    try {
      const result = await adminApi.getReports(params);

      set({
        reports: result.items,
        reportPagination: result.pagination,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // REVIEW REPORT
  // ========================================

  reviewReport: async (id, payload) => {
    set({ updating: true, error: null });

    try {
      await adminApi.reviewReport(id, payload);

      set((state) => ({
        reports: state.reports.map((report) =>
          report.id === id ? { ...report, status: payload.status } : report,
        ),
        updating: false,
      }));
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // AUDIT LOGS
  // ========================================

  fetchAuditLogs: async (params = {}) => {
    set({ loading: true, error: null });

    try {
      const result = await adminApi.getAuditLogs(params);

      set({
        auditLogs: result.items,
        auditPagination: result.pagination,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // ALL SKILL SERVICES
  // ========================================

  fetchSkillServices: async (params = {}) => {
    set({ loading: true, error: null });

    try {
      const result = await adminApi.getSkillServices(params);

      set({
        skillServices: result.items,
        skillServicePagination: result.pagination,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // PENDING SKILL SERVICES
  // ========================================

  fetchPendingSkillServices: async () => {
    set({ loading: true, error: null });

    try {
      const pendingSkillServices = await adminApi.getPendingSkillServices();

      set({
        pendingSkillServices,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // REVIEW SKILL SERVICE
  // ========================================

  reviewSkillService: async (id, payload) => {
    set({ updating: true, error: null });

    try {
      await adminApi.reviewSkillService(id, payload);

      set((state) => ({
        pendingSkillServices: state.pendingSkillServices.filter(
          (service) => service.id !== id,
        ),

        skillServices: state.skillServices.filter((service) =>
          payload.decision === "APPROVE"
            ? service.id !== id
            : service.id !== id,
        ),

        updating: false,
      }));
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ========================================
  // CLEAR ADMIN STATE
  // ========================================

  clearAdminState: () => {
    set(initialState);
  },
}));
