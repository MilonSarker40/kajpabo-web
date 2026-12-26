import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

// API response helpers
function getData<T>(response: { data: unknown }): T {
  const body = response.data as {
    data?: T;
  };

  return (body?.data ?? response.data) as T;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminDashboardStats {
  users: {
    total: number;
    active: number;
    clients: number;
    employees: number;
  };
  jobs: {
    total: number;
    pending: number;
    published: number;
  };
  projects: {
    total: number;
    pending: number;
    open: number;
  };
  pendingReports: number;
  totalApplications: number;
  totalProposals: number;
}

export interface Job {
  id: string;
  title: string;
  description?: string;
  status: string;
  jobType?: string;
  employmentType?: string;
  location?: string;
  salaryMin?: number | string | null;
  salaryMax?: number | string | null;
  createdAt?: string;
  deadline?: string | null;
  _count?: {
    applications?: number;
  };
  category?: {
    name?: string;
  };
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  status: string;
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  currency?: string;
  createdAt?: string;
  category?: {
    name?: string;
  };
  _count?: {
    proposals?: number;
  };
}

export interface Application {
  id: string;
  status: string;
  createdAt?: string;
  job?: {
    id: string;
    title: string;
    client?: {
      name?: string;
      company?: {
        name?: string;
      };
    };
  };
}

export interface Proposal {
  id: string;
  status: string;
  proposedBudget?: number | string;
  createdAt?: string;
  project?: {
    id: string;
    title: string;
  };
}

// ADMIN
export async function getAdminDashboard() {
  const response = await apiClient.get(API_ENDPOINTS.ADMIN.DASHBOARD);

  return getData<AdminDashboardStats>(response);
}

// CLIENT
export async function getMyJobs() {
  const response = await apiClient.get(API_ENDPOINTS.JOBS.MINE);

  return getData<Job[]>(response);
}

export async function getMyProjects() {
  const response = await apiClient.get(API_ENDPOINTS.PROJECTS.MINE);

  return getData<Project[]>(response);
}

export async function getJobApplicants(jobId: string) {
  const response = await apiClient.get(
    API_ENDPOINTS.APPLICATIONS.JOB_APPLICANTS(jobId),
  );

  return getData<Application[]>(response);
}

export async function getProjectProposals(projectId: string) {
  const response = await apiClient.get(
    API_ENDPOINTS.PROJECTS.PROPOSALS(projectId),
  );

  return getData<Proposal[]>(response);
}

// EMPLOYEE
export async function getMyApplications() {
  const response = await apiClient.get(API_ENDPOINTS.APPLICATIONS.MINE);

  return getData<Application[]>(response);
}

export async function getMyProposals() {
  const response = await apiClient.get(API_ENDPOINTS.PROJECTS.MY_PROPOSALS);

  return getData<Proposal[]>(response);
}

export async function getAvailableJobs() {
  const response = await apiClient.get(API_ENDPOINTS.JOBS.LIST, {
    params: {
      page: 1,
      limit: 5,
      status: "PUBLISHED",
    },
  });

  return getData<PaginatedResult<Job>>(response);
}

export async function getMyResumes() {
  const response = await apiClient.get(API_ENDPOINTS.RESUMES.LIST);

  return getData<Array<{ id: string; isDefault?: boolean }>>(response);
}

export async function getMySkills() {
  const response = await apiClient.get(API_ENDPOINTS.SKILLS.MINE);

  return getData<unknown[]>(response);
}
