"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import type { UserRole } from "@/modules/auth/auth.types";

// ==========================================
// AUTH GUARD PROPS
// ==========================================

interface AuthGuardProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

// Preserve the previous named type export.

export type { UserRole } from "@/modules/auth/auth.types";

// ==========================================
// AUTH GUARD
// ==========================================

export default function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  // ========================================
  // AUTH STORE
  // ========================================

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  // ========================================
  // ROLE PERMISSION
  // ========================================

  const hasAllowedRole =
    !!user && (!allowedRoles || allowedRoles.includes(user.role));

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  useEffect(() => {
    if (!isInitialized) {
      return;
    }

    // ======================================
    // GUEST USER
    // ======================================

    if (!isAuthenticated || !user) {
      // Preserve only the expected job application URL.

      const isApplyPage = /^\/jobs\/[a-zA-Z0-9_-]+\/apply\/?$/.test(pathname);

      if (isApplyPage) {
        router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);

        return;
      }

      router.replace("/login");

      return;
    }

    // ======================================
    // ROLE ACCESS CHECK
    // ======================================

    if (!hasAllowedRole) {
      router.replace("/unauthorized");
    }
  }, [isInitialized, isAuthenticated, user, hasAllowedRole, pathname, router]);

  // ========================================
  // LOADING SESSION
  // ========================================

  if (!isInitialized) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="size-10 animate-spin text-indigo-600" />

          <div>
            <p className="text-sm font-semibold text-slate-700">
              Checking your session...
            </p>

            <p className="mt-1 text-xs text-slate-500">Please wait a moment.</p>
          </div>
        </div>
      </div>
    );
  }

  // ========================================
  // UNAUTHENTICATED USER
  // ========================================

  if (!isAuthenticated || !user) {
    return null;
  }

  // ========================================
  // UNAUTHORIZED ROLE
  // ========================================

  if (!hasAllowedRole) {
    return null;
  }

  // ========================================
  // AUTHORIZED CONTENT
  // ========================================

  return <>{children}</>;
}
