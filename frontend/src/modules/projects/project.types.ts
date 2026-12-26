export type ProjectStatus =
  | "DRAFT"
  | "PENDING"
  | "OPEN"
  | "REJECTED"
  | "IN_PROGRESS";

export type ProposalStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export interface ProjectClient {
  id: string;
  name: string;
  email: string;
  company?: {
    name: string;
    logoUrl: string | null;
    verified: boolean;
  } | null;
}

export interface Project {
  id: string;
  clientId: string;
  title: string;
  description: string;
  category: string | null;
  skills: string[];
  budgetMin: number | string | null;
  budgetMax: number | string | null;
  currency: string;
  deadline: string | null;
  status: ProjectStatus;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
  client?: ProjectClient;
  _count?: {
    proposals: number;
  };
}

export interface EmployeeProfile {
  headline: string | null;
  district: string | null;
  skills: string[];
  education?: unknown;
  experience?: unknown;
  profileCompleted?: boolean;
}

export interface ProjectEmployee {
  id: string;
  name: string;
  email: string;
  profile?: EmployeeProfile | null;
  resumes?: {
    id: string;
    title: string;
    fileUrl: string;
    isDefault: boolean;
  }[];
}

export interface Proposal {
  id: string;
  projectId: string;
  employeeId: string;
  coverLetter: string;
  proposedBudget: number | string;
  deliveryDays: number;
  status: ProposalStatus;
  createdAt: string;
  updatedAt: string;
  employee?: ProjectEmployee;
  project?: Project & {
    client?: ProjectClient;
  };
}

export interface CreateProjectPayload {
  title: string;
  description: string;
  category?: string | null;
  skills?: string[];
  budgetMin?: number | null;
  budgetMax?: number | null;
  deadline?: string | null;
}

export type UpdateProjectPayload = Partial<CreateProjectPayload>;

export interface ProjectSearchParams {
  q?: string;
  page?: number;
  limit?: number;
}

export interface ProjectPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: ProjectPagination;
}

export interface CreateProposalPayload {
  coverLetter: string;
  bidAmount: number;
  deliveryDays: number;
}

export interface ProposalDecisionPayload {
  status: "ACCEPTED" | "REJECTED";
}
