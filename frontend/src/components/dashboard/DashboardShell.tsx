"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useNotificationSocket } from "@/modules/notifications/useNotificationSocket";
import type { AuthUser, UserRole } from "@/modules/auth/auth.types";
import DashboardHeader from "./DashboardHeader";
import DashboardSidebar from "./DashboardSidebar";

// ==========================================
// DASHBOARD SHELL PROPS
// ==========================================

interface DashboardShellProps {
  children: ReactNode;
}

// ==========================================
// DASHBOARD CONTENT PROPS
// ==========================================

interface DashboardContentProps {
  user: AuthUser;
  children: ReactNode;
}

// ==========================================
// ALLOWED DASHBOARD ROLES
// ==========================================

const ALLOWED_ROLES: UserRole[] = ["ADMIN", "CLIENT", "EMPLOYEE"];

// ==========================================
// ROLE-BASED ROUTE CONFIGURATION
// ==========================================

const ROLE_ROUTE_PREFIXES: {
  prefix: string;
  role: UserRole;
}[] = [
  {
    prefix: "/dashboard/admin",
    role: "ADMIN",
  },
  {
    prefix: "/dashboard/client",
    role: "CLIENT",
  },
  {
    prefix: "/dashboard/employee",
    role: "EMPLOYEE",
  },
];

// ==========================================
// VALIDATE DASHBOARD ROLE
// ==========================================

function isAllowedDashboardRole(role: UserRole): boolean {
  return ALLOWED_ROLES.includes(role);
}

// ==========================================
// GET REQUIRED ROUTE ROLE
// ==========================================

function getRequiredRole(pathname: string): UserRole | null {
  const restrictedRoute = ROLE_ROUTE_PREFIXES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  return restrictedRoute?.role ?? null;
}

// ==========================================
// GET PROFILE URL
// ==========================================

function getProfileHref(role: UserRole): string {
  switch (role) {
    case "EMPLOYEE":
      return "/dashboard/employee/profile";

    case "CLIENT":
      return "/dashboard/client/company-profile";

    case "ADMIN":
      return "/dashboard/admin/users";

    default:
      return "/dashboard";
  }
}

// ==========================================
// DASHBOARD LOADING
// ==========================================

function DashboardLoading({
  message = "Loading your dashboard...",
}: {
  message?: string;
}) {
  return (
    <div
      role="status"
      className="flex min-h-screen items-center justify-center bg-[#edf3ff] px-4"
    >
      <div className="text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-white bg-white/80 shadow-sm">
          <Loader2 size={30} className="animate-spin text-blue-600" />
        </div>

        <p className="mt-4 text-sm font-semibold text-slate-700">{message}</p>

        <p className="mt-1 text-xs text-slate-500">Please wait a moment.</p>
      </div>
    </div>
  );
}

// ==========================================
// PROTECTED DASHBOARD CONTENT
// ==========================================

function DashboardContent({ user, children }: DashboardContentProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ========================================
  // GLOBAL DASHBOARD NOTIFICATION RUNTIME
  // ========================================

  // Mount once for the authenticated dashboard, not in individual pages
  // or badge components. This shared content stays mounted when switching
  // between dashboard pages for the same account.
  // The hook manages listener cleanup and uses the shared socket; it
  // does not disconnect the messaging connection on unmount.
  useNotificationSocket({ currentUserId: user.id });

  const profileHref = getProfileHref(user.role);

  return (
    <div className="min-h-screen bg-[#edf3ff] p-0 sm:p-4 lg:p-6">
      <div className="flex min-h-[calc(100vh-48px)] overflow-hidden rounded-none border border-white/80 bg-white shadow-[0_20px_70px_rgba(56,87,150,0.09)] sm:rounded-[24px]">
        {/* ==================================
            SIDEBAR
        ================================== */}

        <DashboardSidebar
          user={user}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* ==================================
            MAIN CONTENT
        ================================== */}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* HEADER */}

          <DashboardHeader
            name={user.name}
            email={user.email}
            profileHref={profileHref}
            onMenuClick={() => setSidebarOpen(true)}
          />

          {/* PAGE CONTENT */}

          <main className="relative flex-1 overflow-x-hidden bg-[#fbfcff] p-4 sm:p-5 lg:p-6 xl:p-7">
            {/* BACKGROUND GLOW */}

            <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-blue-50/80 to-transparent" />

            <div className="relative z-[1] w-full">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// DASHBOARD SHELL
// ==========================================

export default function DashboardShell({ children }: DashboardShellProps) {
  const router = useRouter();

  const pathname = usePathname();

  // ========================================
  // AUTH STORE
  // ========================================
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  // ========================================
  // CHECK DASHBOARD ACCESS
  // ========================================
  const requiredRole = getRequiredRole(pathname);
  const hasValidSession = isAuthenticated && Boolean(user);
  const hasValidRole = !!user && isAllowedDashboardRole(user.role);
  const hasRoutePermission =
    !!user && (requiredRole === null || user.role === requiredRole);

  // ========================================
  // HANDLE AUTH REDIRECT
  // ========================================

  useEffect(() => {
    // Wait for AuthProvider hydration.
    if (!isInitialized) {
      return;
    }

    // Redirect Guest User.
    if (!hasValidSession) {
      router.replace("/login");

      return;
    }

    // Reject unsupported account roles.
    if (!hasValidRole) {
      router.replace("/unauthorized");

      return;
    }

    // Redirect users attempting to access
    // another role's dashboard.
    if (!hasRoutePermission) {
      router.replace("/dashboard");
    }
  }, [
    isInitialized,
    hasValidSession,
    hasValidRole,
    hasRoutePermission,
    router,
  ]);

  // ========================================
  // SESSION HYDRATION
  // ========================================
  if (!isInitialized) {
    return <DashboardLoading message="Checking your session..." />;
  }

  // ========================================
  // UNAUTHENTICATED USER
  // ========================================
  if (!hasValidSession || !user) {
    return <DashboardLoading message="Redirecting to sign in..." />;
  }

  // ========================================
  // INVALID ACCOUNT ROLE
  // ========================================
  if (!hasValidRole) {
    return <DashboardLoading message="Checking account permissions..." />;
  }

  // ========================================
  // PREVENT UNAUTHORIZED UI RENDERING
  // ========================================
  if (!hasRoutePermission) {
    return <DashboardLoading message="Redirecting to your dashboard..." />;
  }

  // ========================================
  // AUTHORIZED DASHBOARD
  // ========================================

  return (
    <DashboardContent key={`${user.id}-${user.role}`} user={user}>
      {children}
    </DashboardContent>
  );
}
