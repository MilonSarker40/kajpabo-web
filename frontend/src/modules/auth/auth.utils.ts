import type { UserRole } from "./auth.types";

// ==========================================
// VALIDATE JOB APPLICATION REDIRECT
// ==========================================

export function getSafeApplyRedirect(
  redirect: string | null | undefined,
): string | null {
  if (!redirect) return null;

  const allowedPattern = /^\/jobs\/[a-zA-Z0-9_-]+\/apply\/?$/;

  return allowedPattern.test(redirect) ? redirect : null;
}

// ==========================================
// DASHBOARD URL
// ==========================================

export function getDashboardUrl(role: UserRole): string {
  switch (role) {
    case "ADMIN":
    case "CLIENT":
    case "EMPLOYEE":
      return "/dashboard";

    default:
      return "/login";
  }
}

// ==========================================
// POST AUTHENTICATION REDIRECT
// ==========================================

export function getPostAuthRedirect(
  role: UserRole,
  redirect?: string | null,
): string {
  const safeRedirect = getSafeApplyRedirect(redirect);

  if (role === "EMPLOYEE" && safeRedirect) {
    return safeRedirect;
  }

  return getDashboardUrl(role);
}

// ==========================================
// BUILD AUTH PAGE URL
// ==========================================

export function buildAuthUrl(
  path: "/login" | "/register",
  redirect?: string | null,
): string {
  const safeRedirect = getSafeApplyRedirect(redirect);

  if (!safeRedirect) {
    return path;
  }

  const params = new URLSearchParams({
    redirect: safeRedirect,
  });

  return `${path}?${params.toString()}`;
}

// ==========================================
// NORMALIZE BANGLADESH PHONE NUMBER
// ==========================================

export function normalizePhoneNumber(value: string): string {
  const phone = value.trim().replace(/[\s()-]/g, "");

  if (/^01[3-9]\d{8}$/.test(phone)) {
    return `+88${phone}`;
  }

  return phone;
}

// ==========================================
// VALIDATE BANGLADESH PHONE NUMBER
// ==========================================

export function isValidPhoneNumber(value: string): boolean {
  const phone = normalizePhoneNumber(value);

  return /^\+8801[3-9]\d{8}$/.test(phone);
}
