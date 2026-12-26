import type { EmploymentType, JobStatus } from "@/modules/jobs/job.types";

// ==========================================
// APPLICATION STATUS
// ==========================================

export type ApplicationStatus =
  | "PENDING"
  | "REVIEWING"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN";

// ==========================================
// CLIENT UPDATABLE APPLICATION STATUS
// ==========================================

export type UpdatableApplicationStatus =
  | "REVIEWING"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "ACCEPTED"
  | "REJECTED";

// ==========================================
// TERMINAL APPLICATION STATUS
// ==========================================

// These statuses cannot be updated again
// using the current application workflow.

export type TerminalApplicationStatus = "ACCEPTED" | "REJECTED" | "WITHDRAWN";

// ==========================================
// APPLICATION STEPS
// ==========================================

export type ApplicationStep = 1 | 2 | 3 | 4 | 5;

// ==========================================
// APPLICATION FILTER
// ==========================================

export type ApplicationStatusFilter = "ALL" | ApplicationStatus;

// ==========================================
// APPLICATION CLIENT
// ==========================================

export interface ApplicationClient {
  id: string;

  name: string;
}

// ==========================================
// APPLICATION JOB
// ==========================================

// Application endpoints may return different
// job selections.
//
// Status updates:
// id, title
//
// Employee application history:
// id, title, slug, district,
// employmentType, status, client

export interface ApplicationJob {
  id: string;

  title: string;

  slug?: string;

  district?: string | null;

  employmentType?: EmploymentType;

  status?: JobStatus;

  client?: ApplicationClient;
}

// ==========================================
// APPLICATION RESUME
// ==========================================

// Represents a selectable employee resume.

export interface ApplicationResume {
  id: string;

  title: string;

  fileUrl: string;

  isDefault: boolean;

  createdAt?: string;
}

// ==========================================
// APPLICATION RESUME UPLOAD RESPONSE
// ==========================================

// Represents a resume uploaded only for an
// individual job application.
//
// POST /applications/resume-upload

export interface ApplicationResumeUploadResponse {
  id: string;

  title: string;

  fileUrl: string;

  createdAt: string;
}

// ==========================================
// APPLICATION EMPLOYEE PROFILE
// ==========================================

export interface ApplicationEmployeeProfile {
  headline: string | null;

  district: string | null;

  skills: string[];

  education?: unknown;

  experience?: unknown;

  profileCompleted?: boolean;
}

// ==========================================
// APPLICATION EMPLOYEE
// ==========================================

// Some update responses return only
// the employee ID and name.
//
// The applicants list returns additional
// employee and profile information.

export interface ApplicationEmployee {
  id: string;

  name: string;

  phone?: string | null;

  email?: string | null;

  avatarUrl?: string | null;

  profile?: ApplicationEmployeeProfile | null;

  resumes?: ApplicationResume[];
}

// ==========================================
// MAIN APPLICATION INTERFACE
// ==========================================

export interface Application {
  // ========================================
  // IDENTIFICATION
  // ========================================

  id: string;

  jobId: string;

  employeeId: string;

  // ========================================
  // APPLICATION INFORMATION
  // ========================================

  coverLetter?: string | null;

  resumeUrl?: string | null;

  // ========================================
  // STATUS
  // ========================================

  status: ApplicationStatus;

  // Existing optional database field.

  clientNote?: string | null;

  // ========================================
  // DATES
  // ========================================

  appliedAt: string;

  updatedAt: string;

  // ========================================
  // RELATIONS
  // ========================================

  job?: ApplicationJob;

  employee?: ApplicationEmployee;
}

// ==========================================
// CREATE APPLICATION PAYLOAD
// ==========================================

// POST /applications

export interface CreateApplicationPayload {
  jobId: string;

  coverLetter: string;

  resumeUrl?: string;
}

// ==========================================
// UPDATE APPLICATION STATUS PAYLOAD
// ==========================================

// PATCH /applications/:id/status

export interface UpdateApplicationStatusPayload {
  status: UpdatableApplicationStatus;
}

// ==========================================
// APPLICATION DRAFT FORM DATA
// ==========================================

// Keep draft data flexible for existing
// and future application form fields.
//
// Draft data retrieved from the API
// must be validated before use.

export type ApplicationDraftFormData = Record<string, unknown>;

// ==========================================
// APPLICATION DRAFT
// ==========================================

export interface ApplicationDraft {
  id: string;

  jobId: string;

  employeeId: string;

  // ========================================
  // SAVED FORM DATA
  // ========================================

  formData: ApplicationDraftFormData;

  currentStep: ApplicationStep;

  // ========================================
  // DATES
  // ========================================

  createdAt: string;

  updatedAt: string;
}

// ==========================================
// SAVE APPLICATION DRAFT PAYLOAD
// ==========================================

export interface SaveApplicationDraftPayload {
  currentStep: ApplicationStep;

  formData: ApplicationDraftFormData;
}

// ==========================================
// APPLICATION API RESPONSE
// ==========================================

// Not all successful API responses include
// a message field.

export interface ApplicationApiResponse<T> {
  success: boolean;

  message?: string;

  data: T;
}

// ==========================================
// APPLICATION STORE STATE
// ==========================================

export interface ApplicationState {
  // ========================================
  // EMPLOYEE APPLICATIONS
  // ========================================

  applications: Application[];

  // ========================================
  // CLIENT JOB APPLICANTS
  // ========================================

  jobApplicants: Application[];

  // ========================================
  // APPLICATION DRAFT
  // ========================================

  draft: ApplicationDraft | null;

  // ========================================
  // LOADING STATES
  // ========================================

  loading: boolean;

  submitting: boolean;

  savingDraft: boolean;

  // ========================================
  // ERROR STATE
  // ========================================

  error: string | null;
}
