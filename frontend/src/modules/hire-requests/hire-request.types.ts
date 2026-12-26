import type { Company } from "@/modules/company/company.types";
import type { SkillStatus } from "@/modules/skills/skill.types";

// ==========================================
// USER ROLES
// ==========================================

export type HireRequestRole = "CLIENT" | "EMPLOYEE";

// ==========================================
// HIRE REQUEST STATUS
// ==========================================

export type HireRequestStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

// ==========================================
// HIRE REQUEST DECISION
// ==========================================

export type HireRequestDecision = "ACCEPTED" | "REJECTED";

// ==========================================
// HIRE REQUEST FILTER
// ==========================================

export type HireRequestFilter = "ALL" | HireRequestStatus;

// ==========================================
// HIRE REQUEST SKILL SERVICE
// NORMALIZED FRONTEND DATA
// ==========================================

export interface HireRequestSkillService {
  id: string;

  title: string;

  slug: string;

  status?: SkillStatus;
}

// ==========================================
// RAW SKILL SERVICE API DATA
// ==========================================

export type RawHireRequestSkillService = Omit<
  HireRequestSkillService,
  "title" | "slug"
> & {
  title: string | null;

  slug: string | null;
};

// ==========================================
// HIRE REQUEST USER
// CLIENT / EMPLOYEE
// ==========================================

export interface HireRequestUser {
  id: string;

  name: string;

  companyName?: string | null;

  company?: Company[];
}

// ==========================================
// HIRE REQUEST CONVERSATION
// ==========================================

export interface HireRequestConversation {
  id: string;

  hireRequestId?: string | null;

  createdAt?: string;

  updatedAt?: string;
}

// ==========================================
// HIRE REQUEST BUDGET
// SUPPORT PRISMA DECIMAL
// ==========================================

export type HireRequestBudget = number | string | null;

// ==========================================
// MAIN HIRE REQUEST
// ==========================================

export interface HireRequest {
  // IDENTIFIERS

  id: string;

  skillServiceId: string;

  senderId: string;

  receiverId: string;

  // PROJECT INFORMATION

  title: string;

  description: string;

  // PRICING

  budget?: HireRequestBudget;

  currency?: string | null;

  // DEADLINE

  deadline?: string | null;

  // STATUS

  status: HireRequestStatus;

  // TIMESTAMPS

  createdAt: string;

  updatedAt: string;

  // RELATIONS

  skillService?: HireRequestSkillService | null;

  sender?: HireRequestUser | null;

  receiver?: HireRequestUser | null;

  conversation?: HireRequestConversation | null;
}

// ==========================================
// RAW API RESPONSE MODEL
// ==========================================

export type RawHireRequest = Omit<HireRequest, "skillService"> & {
  skillService?: RawHireRequestSkillService | null;
};

// ==========================================
// CREATE HIRE REQUEST PAYLOAD
// ==========================================

export interface CreateHireRequestPayload {
  skillServiceId: string;

  title: string;

  description: string;

  budget?: number;

  deadline?: string;
}

// ==========================================
// RESPOND TO HIRE REQUEST PAYLOAD
// ==========================================

export interface RespondHireRequestPayload {
  decision: HireRequestDecision;
}

// ==========================================
// HIRE REQUEST ACTION RESPONSE
// ACCEPT / REJECT
// ==========================================

export interface HireRequestActionResponse {
  request: HireRequest;

  conversation?: HireRequestConversation | null;
}

// ==========================================
// RAW HIRE REQUEST ACTION RESPONSE
// ==========================================

export interface RawHireRequestActionResponse {
  request: RawHireRequest;

  conversation?: HireRequestConversation | null;
}

// ==========================================
// GENERIC API RESPONSE
// ==========================================

export interface HireRequestApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// ==========================================
// HIRE REQUEST FORM DATA
// ==========================================

export interface HireRequestFormData {
  title: string;
  description: string;
  budget: string;
  deadline: string;
}

// ==========================================
// HIRE REQUEST STATUS COUNTS
// ==========================================

export type HireRequestStatusCounts = Record<HireRequestFilter, number>;

// ==========================================
// HIRE REQUEST STORE STATE
// ==========================================

export interface HireRequestState {
  requests: HireRequest[];
  conversation: HireRequestConversation | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  successMessage: string | null;
}
