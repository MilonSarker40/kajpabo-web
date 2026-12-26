import type {
  HireRequest,
  RawHireRequest,
  HireRequestRole,
  HireRequestStatus,
  HireRequestFilter,
  HireRequestBudget,
  HireRequestSkillService,
} from "./hire-request.types";

// ==========================================
// VALIDATION LIMITS
// MATCH BACKEND VALIDATION
// ==========================================

export const HIRE_REQUEST_LIMITS = {
  titleMin: 5,
  titleMax: 150,

  descriptionMin: 20,
  descriptionMax: 5000,

  budgetMin: 0.01,
  budgetMax: 1_000_000_000,
} as const;

// ==========================================
// DEFAULT VALUES
// ==========================================

export const DEFAULT_HIRE_CURRENCY = "BDT";

export const DEFAULT_HIRE_FILTER: HireRequestFilter = "ALL";

// ==========================================
// REQUEST STATUSES
// ==========================================

export const HIRE_REQUEST_STATUSES: readonly HireRequestStatus[] = [
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
];

// ==========================================
// REQUEST FILTERS
// ==========================================

export const HIRE_REQUEST_FILTERS: readonly HireRequestFilter[] = [
  "ALL",
  ...HIRE_REQUEST_STATUSES,
];

// ==========================================
// STATUS LABELS
// ==========================================

export const HIRE_REQUEST_STATUS_LABELS: Record<HireRequestStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

// ==========================================
// STATUS STYLES
// ==========================================

export const HIRE_REQUEST_STATUS_STYLES: Record<HireRequestStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-slate-200 bg-slate-100 text-slate-600",
  COMPLETED: "border-blue-200 bg-blue-50 text-blue-700",
};

// ==========================================
// FILTER LABELS
// ==========================================

export const HIRE_REQUEST_FILTER_LABELS: Record<HireRequestFilter, string> = {
  ALL: "All Requests",

  ...HIRE_REQUEST_STATUS_LABELS,
};

// ==========================================
// DASHBOARD ROUTES
// ==========================================

export const HIRE_REQUEST_ROUTES = {
  MARKETPLACE: "/skills",
  CLIENT: "/dashboard/client/hire-requests",
  EMPLOYEE: "/dashboard/employee/hire-requests",
  MESSAGES: "/dashboard/messages",

  CONVERSATION: (id: string) => `/dashboard/messages/${encodeURIComponent(id)}`,
} as const;

// ==========================================
// NORMALIZE API RESPONSE
// ==========================================

export function normalizeHireRequest(request: RawHireRequest): HireRequest {
  return {
    ...request,
    skillService: request.skillService
      ? {
          ...request.skillService,
          title: request.skillService.title?.trim() || "Skill Service",
          slug: request.skillService.slug?.trim() || request.skillService.id,
        }
      : null,
  };
}

// ==========================================
// OWNERSHIP VALIDATION
// ==========================================

export function isHireRequestOwner(
  request: HireRequest,
  role: HireRequestRole,
  currentUserId: string,
): boolean {
  if (!currentUserId) return false;

  return role === "CLIENT"
    ? request.senderId === currentUserId
    : request.receiverId === currentUserId;
}

// ==========================================
// EMPLOYEE: CAN RESPOND
// ==========================================

export function canRespondToHireRequest(
  request: HireRequest,
  role: HireRequestRole,
  currentUserId: string,
): boolean {
  return (
    role === "EMPLOYEE" &&
    request.status === "PENDING" &&
    isHireRequestOwner(request, role, currentUserId)
  );
}

// ==========================================
// CLIENT: CAN CANCEL
// ==========================================

export function canCancelHireRequest(
  request: HireRequest,
  role: HireRequestRole,
  currentUserId: string,
): boolean {
  return (
    role === "CLIENT" &&
    request.status === "PENDING" &&
    isHireRequestOwner(request, role, currentUserId)
  );
}

// ==========================================
// CLIENT / EMPLOYEE: CAN OPEN CONVERSATION
// ==========================================

export function canOpenHireConversation(
  request: HireRequest,
  role: HireRequestRole,
  currentUserId: string,
): boolean {
  return (
    request.status === "ACCEPTED" &&
    Boolean(request.conversation?.id) &&
    isHireRequestOwner(request, role, currentUserId)
  );
}

// ==========================================
// GET SERVICE URL
// ==========================================

export function getHireRequestServiceHref(
  service?: HireRequestSkillService | null,
): string | null {
  if (!service) return null;

  // Non-approved services are not publicly available.
  if (service.status && service.status !== "APPROVED") {
    return null;
  }

  const identifier = service.slug?.trim() || service.id;
  if (!identifier) return null;

  return `/skills/${encodeURIComponent(identifier)}`;
}

// ==========================================
// FORMAT PROJECT BUDGET
// ==========================================

export function formatHireRequestBudget(
  budget?: HireRequestBudget,

  currency: string | null = DEFAULT_HIRE_CURRENCY,
): string {
  if (
    budget === undefined ||
    budget === null ||
    (typeof budget === "string" && !budget.trim())
  ) {
    return "Not specified";
  }
  const amount = Number(budget);

  if (!Number.isFinite(amount) || amount <= 0) {
    return "Not specified";
  }

  const currencyCode = currency?.trim().toUpperCase() || DEFAULT_HIRE_CURRENCY;
  const validCurrency = /^[A-Z]{3}$/.test(currencyCode)
    ? currencyCode
    : DEFAULT_HIRE_CURRENCY;

  const formattedAmount = amount.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  });

  return validCurrency === "BDT"
    ? `৳${formattedAmount}`
    : `${validCurrency} ${formattedAmount}`;
}

// ==========================================
// FORMAT DATE
// ==========================================

export function formatHireRequestDate(value?: string | Date | null): string {
  if (!value) {
    return "Not specified";
  }

  const date = value instanceof Date ? value : new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}
