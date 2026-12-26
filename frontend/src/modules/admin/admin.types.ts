export interface AdminDashboardStats {
  users: { total: number; active: number; clients: number; employees: number };
  jobs: { total: number; pending: number; published: number };
  projects: { total: number; pending: number; open: number };
  skillServices: { total: number; pending: number; approved: number };
  pendingReports: number;
  totalApplications: number;
  totalProposals: number;
}

export type AdminUserRole = "ADMIN" | "CLIENT" | "EMPLOYEE";
export type AdminUserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "DELETED";
export type ReviewDecision = "APPROVE" | "REJECT";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: AdminUserRole;
  status: AdminUserStatus;
  phoneVerified: boolean;
  emailVerified: boolean;
  createdAt: string;
}

export interface UserListParams {
  q?: string;
  role?: AdminUserRole;
  status?: AdminUserStatus;
  page?: number;
  limit?: number;
}

export interface UserListResponse {
  items: AdminUser[];
  pagination: Pagination;
}

export interface UpdateUserStatusPayload {
  status: "ACTIVE" | "SUSPENDED";
  reason: string;
}

export interface AdminJobClient {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: { name: string; logoUrl: string | null; verified: boolean } | null;
}

export interface AdminJobCategory {
  id: string;
  name: string;
}

export interface PendingJob {
  id: string;
  title: string;
  description?: string;
  status: string;
  createdAt: string;
  client: AdminJobClient;
  category: AdminJobCategory | null;
  [key: string]: unknown;
}

export interface PendingProject {
  id: string;
  title: string;
  description?: string;
  status: string;
  createdAt: string;
  client: AdminJobClient;
  _count: { proposals: number };
  [key: string]: unknown;
}

export interface ReviewPayload {
  decision: ReviewDecision;
  reason?: string;
}

export type ReportStatus = "PENDING" | "REVIEWING" | "RESOLVED" | "DISMISSED";

export interface AdminReport {
  id: string;
  status: ReportStatus;
  targetType: string;
  targetId: string;
  reason?: string;
  description?: string;
  adminNote?: string | null;
  createdAt: string;
  reporter: { id: string; name: string };
  reviewer: { id: string; name: string } | null;
}

export interface ReportListParams {
  status?: ReportStatus;
  page?: number;
  limit?: number;
}

export interface ReportListResponse {
  items: AdminReport[];
  pagination: Pagination;
}

export interface ReviewReportPayload {
  status: "REVIEWING" | "RESOLVED" | "DISMISSED";
  reason: string;
}

export interface AdminAuditLog {
  id: string;
  adminId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldData?: unknown;
  newData?: unknown;
  ipAddress?: string | null;
  createdAt: string;
  admin: { id: string; name: string };
}

export interface AuditLogParams {
  page?: number;
  limit?: number;
}

export interface AuditLogResponse {
  items: AdminAuditLog[];
  pagination: Pagination;
}

export type AdminSkillServiceStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PAUSED";
export type AdminSkillPricingType = "HOURLY" | "FIXED" | "NEGOTIABLE";
export type AdminSkillWorkMode = "REMOTE" | "ONSITE" | "HYBRID";

export interface AdminSkillService {
  id: string;
  userId: string;
  title: string | null;
  slug: string | null;
  category: string | null;
  description: string | null;
  skills: string[];
  experience: string | null;
  education: string | null;
  pricingType: AdminSkillPricingType | null;
  hourlyRate: number | string | null;
  fixedPrice: number | string | null;
  isNegotiable: boolean;
  currency: string;
  workMode: AdminSkillWorkMode | null;
  district: string | null;
  location: string | null;
  coverImageUrl: string | null;
  requirements: string[];
  deliverables: string[];
  includedItems: string[];
  languages: string[];
  deliveryDays: number | null;
  availability: string | null;
  status: AdminSkillServiceStatus;
  rejectionReason: string | null;
  publishedAt: string | null;
  pausedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  portfolioItems: Array<{ id: string; [key: string]: unknown }>;
  _count: { hireRequests: number };
}

export interface SkillServiceListParams {
  q?: string;
  status?: AdminSkillServiceStatus;
  category?: string;
  district?: string;
  workMode?: AdminSkillWorkMode;
  pricingType?: AdminSkillPricingType;
  page?: number;
  limit?: number;
}

export interface SkillServiceListResponse {
  items: AdminSkillService[];
  pagination: Pagination;
}

export interface AdminApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
