import type {
  ApplicationStatus,
  ApplicationStep,
  UpdatableApplicationStatus,
} from "./application.types";

// ==========================================
// APPLICATION STATUS LABELS
// ==========================================

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "Pending",

  REVIEWING: "Under Review",

  SHORTLISTED: "Shortlisted",

  INTERVIEW: "Interview",

  ACCEPTED: "Accepted",

  REJECTED: "Rejected",

  WITHDRAWN: "Withdrawn",
};

// ==========================================
// APPLICATION STATUS STYLES
// ==========================================

export const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",

  REVIEWING: "border-blue-200 bg-blue-50 text-blue-700",

  SHORTLISTED: "border-violet-200 bg-violet-50 text-violet-700",

  INTERVIEW: "border-indigo-200 bg-indigo-50 text-indigo-700",

  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-700",

  REJECTED: "border-red-200 bg-red-50 text-red-700",

  WITHDRAWN: "border-slate-200 bg-slate-100 text-slate-600",
};

// ==========================================
// APPLICATION STATUS DOT COLORS
// ==========================================

export const APPLICATION_STATUS_DOT_STYLES: Record<ApplicationStatus, string> =
  {
    PENDING: "bg-amber-500",

    REVIEWING: "bg-blue-500",

    SHORTLISTED: "bg-violet-500",

    INTERVIEW: "bg-indigo-500",

    ACCEPTED: "bg-emerald-500",

    REJECTED: "bg-red-500",

    WITHDRAWN: "bg-slate-400",
  };

// ==========================================
// APPLICATION STATUS DESCRIPTIONS
// ==========================================

export const APPLICATION_STATUS_DESCRIPTIONS: Record<
  ApplicationStatus,
  string
> = {
  PENDING: "Your application has been submitted successfully.",

  REVIEWING: "The employer is currently reviewing your application.",

  SHORTLISTED: "You have been shortlisted for the next stage.",

  INTERVIEW: "You have been selected for the interview stage.",

  ACCEPTED: "Congratulations! Your application has been accepted.",

  REJECTED: "The employer has decided not to proceed with your application.",

  WITHDRAWN: "You have withdrawn your application.",
};

// ==========================================
// APPLICATION STATUSES
// ==========================================

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "PENDING",

  "REVIEWING",

  "SHORTLISTED",

  "INTERVIEW",

  "ACCEPTED",

  "REJECTED",

  "WITHDRAWN",
];

// ==========================================
// APPLICATION STATUS FILTERS
// ==========================================

export const APPLICATION_STATUS_FILTERS: {
  value: "ALL" | ApplicationStatus;
  label: string;
}[] = [
  {
    value: "ALL",
    label: "All Applications",
  },

  ...APPLICATION_STATUSES.map((status) => ({
    value: status,
    label: APPLICATION_STATUS_LABELS[status],
  })),
];

// ==========================================
// CLIENT UPDATABLE STATUSES
// ==========================================

export const UPDATABLE_APPLICATION_STATUSES: UpdatableApplicationStatus[] = [
  "REVIEWING",

  "SHORTLISTED",

  "INTERVIEW",

  "ACCEPTED",

  "REJECTED",
];

// ==========================================
// CLIENT STATUS OPTIONS
// ==========================================

export const APPLICATION_STATUS_OPTIONS: {
  value: UpdatableApplicationStatus;
  label: string;
}[] = UPDATABLE_APPLICATION_STATUSES.map((status) => ({
  value: status,

  label: APPLICATION_STATUS_LABELS[status],
}));

// ==========================================
// TERMINAL APPLICATION STATUSES
// ==========================================

// These statuses represent completed outcomes.
// Further status changes are disabled in the UI.

export const TERMINAL_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  "ACCEPTED",

  "REJECTED",

  "WITHDRAWN",
];

// ==========================================
// ACTIVE APPLICATION STATUSES
// ==========================================

export const ACTIVE_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  "PENDING",

  "REVIEWING",

  "SHORTLISTED",

  "INTERVIEW",
];

// ==========================================
// APPLICATION STATUS TRANSITIONS
// ==========================================

// Non-terminal applications can be updated
// using the supported client status actions.
//
// The backend remains responsible for
// validating permissions and transitions.

export const APPLICATION_STATUS_TRANSITIONS: Record<
  ApplicationStatus,
  readonly UpdatableApplicationStatus[]
> = {
  PENDING: ["REVIEWING", "SHORTLISTED", "INTERVIEW", "ACCEPTED", "REJECTED"],

  REVIEWING: ["SHORTLISTED", "INTERVIEW", "ACCEPTED", "REJECTED"],

  SHORTLISTED: ["REVIEWING", "INTERVIEW", "ACCEPTED", "REJECTED"],

  INTERVIEW: ["REVIEWING", "SHORTLISTED", "ACCEPTED", "REJECTED"],

  ACCEPTED: [],

  REJECTED: [],

  WITHDRAWN: [],
};

// ==========================================
// APPLICATION FORM CONFIGURATION
// ==========================================

export const TOTAL_APPLICATION_STEPS = 5;

export const FIRST_APPLICATION_STEP: ApplicationStep = 1;

export const LAST_APPLICATION_STEP: ApplicationStep = 5;

// ==========================================
// APPLICATION FORM STEPS
// ==========================================

interface ApplicationStepConfig {
  id: ApplicationStep;

  title: string;

  shortTitle: string;

  description: string;
}

export const APPLICATION_STEPS: ApplicationStepConfig[] = [
  {
    id: 1,

    title: "Personal Information",

    shortTitle: "Personal Info",

    description: "Review your personal information and contact details.",
  },

  {
    id: 2,

    title: "Professional Information",

    shortTitle: "Professional Info",

    description: "Provide your professional summary and relevant skills.",
  },

  {
    id: 3,

    title: "Education & Experience",

    shortTitle: "Experience",

    description: "Review your educational background and work experience.",
  },

  {
    id: 4,

    title: "Cover Letter & Resume",

    shortTitle: "Resume",

    description: "Write your cover letter and attach your resume.",
  },

  {
    id: 5,

    title: "Review & Submit",

    shortTitle: "Review",

    description:
      "Review all your information before submitting your application.",
  },
];

// ==========================================
// COVER LETTER CONFIGURATION
// ==========================================

export const MIN_COVER_LETTER_LENGTH = 20;

export const MAX_COVER_LETTER_LENGTH = 5000;

// ==========================================
// APPLICATION RESUME CONFIGURATION
// ==========================================

export const MAX_APPLICATION_RESUME_SIZE_MB = 5;

export const MAX_APPLICATION_RESUME_SIZE =
  MAX_APPLICATION_RESUME_SIZE_MB * 1024 * 1024;

export const APPLICATION_RESUME_MIME_TYPE = "application/pdf";

export const APPLICATION_RESUME_EXTENSION = ".pdf";

export const APPLICATION_RESUME_ACCEPT = ".pdf,application/pdf";

// ==========================================
// DRAFT AUTOSAVE CONFIGURATION
// ==========================================

export const APPLICATION_DRAFT_AUTOSAVE_DELAY = 1000;

// ==========================================
// APPLICATION PAGINATION
// ==========================================

export const DEFAULT_APPLICATION_PAGE = 1;

export const DEFAULT_APPLICATION_PAGE_SIZE = 10;

export const APPLICATION_PAGE_SIZE_OPTIONS = [10, 20, 50];

// ==========================================
// FORMAT APPLICATION STATUS
// ==========================================

export function formatApplicationStatus(status: ApplicationStatus): string {
  return APPLICATION_STATUS_LABELS[status] ?? status;
}

// ==========================================
// GET APPLICATION STATUS STYLE
// ==========================================

export function getApplicationStatusStyle(status: ApplicationStatus): string {
  return (
    APPLICATION_STATUS_STYLES[status] ??
    "border-slate-200 bg-slate-100 text-slate-600"
  );
}

// ==========================================
// GET APPLICATION STATUS DOT STYLE
// ==========================================

export function getApplicationStatusDotStyle(
  status: ApplicationStatus,
): string {
  return APPLICATION_STATUS_DOT_STYLES[status] ?? "bg-slate-400";
}

// ==========================================
// GET APPLICATION STATUS DESCRIPTION
// ==========================================

export function getApplicationStatusDescription(
  status: ApplicationStatus,
): string {
  return (
    APPLICATION_STATUS_DESCRIPTIONS[status] ??
    "Application status is unavailable."
  );
}

// ==========================================
// CHECK TERMINAL APPLICATION STATUS
// ==========================================

export function isTerminalApplicationStatus(
  status: ApplicationStatus,
): boolean {
  return TERMINAL_APPLICATION_STATUSES.includes(status);
}

// ==========================================
// CHECK ACTIVE APPLICATION STATUS
// ==========================================

export function isActiveApplicationStatus(status: ApplicationStatus): boolean {
  return ACTIVE_APPLICATION_STATUSES.includes(status);
}

// ==========================================
// CHECK IF CLIENT CAN UPDATE STATUS
// ==========================================

export function canUpdateApplicationStatus(
  currentStatus: ApplicationStatus,

  nextStatus: UpdatableApplicationStatus,
): boolean {
  if (currentStatus === nextStatus) {
    return false;
  }

  const availableStatuses = APPLICATION_STATUS_TRANSITIONS[currentStatus] ?? [];

  return availableStatuses.includes(nextStatus);
}

// ==========================================
// GET AVAILABLE APPLICATION STATUS OPTIONS
// ==========================================

export function getAvailableApplicationStatuses(
  currentStatus: ApplicationStatus,
): UpdatableApplicationStatus[] {
  return [...(APPLICATION_STATUS_TRANSITIONS[currentStatus] ?? [])];
}

// ==========================================
// CHECK IF EMPLOYEE CAN WITHDRAW
// ==========================================

export function canWithdrawApplication(status: ApplicationStatus): boolean {
  return isActiveApplicationStatus(status);
}

// ==========================================
// NORMALIZE APPLICATION STEP
// ==========================================

export function normalizeApplicationStep(step: number): ApplicationStep {
  if (!Number.isFinite(step)) {
    return FIRST_APPLICATION_STEP;
  }

  return Math.min(
    LAST_APPLICATION_STEP,

    Math.max(FIRST_APPLICATION_STEP, Math.floor(step)),
  ) as ApplicationStep;
}

// ==========================================
// GET NEXT APPLICATION STEP
// ==========================================

export function getNextApplicationStep(
  currentStep: ApplicationStep,
): ApplicationStep {
  return normalizeApplicationStep(currentStep + 1);
}

// ==========================================
// GET PREVIOUS APPLICATION STEP
// ==========================================

export function getPreviousApplicationStep(
  currentStep: ApplicationStep,
): ApplicationStep {
  return normalizeApplicationStep(currentStep - 1);
}

// ==========================================
// GET APPLICATION FORM PROGRESS
// ==========================================

// Step 1 = 0%
// Step 2 = 25%
// Step 3 = 50%
// Step 4 = 75%
// Step 5 = 100%

export function getApplicationProgress(currentStep: ApplicationStep): number {
  const safeStep = normalizeApplicationStep(currentStep);

  return Math.round(((safeStep - 1) / (TOTAL_APPLICATION_STEPS - 1)) * 100);
}

// ==========================================
// CHECK FIRST APPLICATION STEP
// ==========================================

export function isFirstApplicationStep(step: ApplicationStep): boolean {
  return step === FIRST_APPLICATION_STEP;
}

// ==========================================
// CHECK LAST APPLICATION STEP
// ==========================================

export function isLastApplicationStep(step: ApplicationStep): boolean {
  return step === LAST_APPLICATION_STEP;
}

// ==========================================
// FORMAT APPLICATION DATE
// ==========================================

export function formatApplicationDate(value?: string | Date | null): string {
  if (!value) {
    return "Not available";
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",

    month: "short",

    year: "numeric",

    timeZone: "Asia/Dhaka",
  }).format(date);
}

// ==========================================
// FORMAT APPLICATION DATE AND TIME
// ==========================================

export function formatApplicationDateTime(
  value?: string | Date | null,
): string {
  if (!value) {
    return "Not available";
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",

    month: "short",

    year: "numeric",

    hour: "numeric",

    minute: "2-digit",

    hour12: true,

    timeZone: "Asia/Dhaka",
  }).format(date);
}

// ==========================================
// FORMAT FILE SIZE
// ==========================================

export function formatApplicationFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ==========================================
// VALIDATE APPLICATION RESUME
// ==========================================

export function validateApplicationResume(file?: File | null): string | null {
  if (!file) {
    return "Please select a resume file.";
  }

  const hasPdfExtension = file.name
    .toLowerCase()
    .endsWith(APPLICATION_RESUME_EXTENSION);

  const hasValidMimeType =
    !file.type || file.type === APPLICATION_RESUME_MIME_TYPE;

  if (!hasPdfExtension || !hasValidMimeType) {
    return "Only PDF resume files are allowed.";
  }

  if (file.size === 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_APPLICATION_RESUME_SIZE) {
    return `Resume file size must not exceed ${MAX_APPLICATION_RESUME_SIZE_MB} MB.`;
  }

  return null;
}

// ==========================================
// VALIDATE COVER LETTER
// ==========================================

export function validateCoverLetter(value: string): string | null {
  const coverLetter = value.trim();

  if (!coverLetter) {
    return "Cover letter is required.";
  }

  if (coverLetter.length < MIN_COVER_LETTER_LENGTH) {
    return `Cover letter must contain at least ${MIN_COVER_LETTER_LENGTH} characters.`;
  }

  if (coverLetter.length > MAX_COVER_LETTER_LENGTH) {
    return `Cover letter must not exceed ${MAX_COVER_LETTER_LENGTH} characters.`;
  }

  return null;
}
