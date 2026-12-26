"use client";

import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import ClientDashboard from "@/components/dashboard/ClientDashboard";
import EmployeeDashboard from "@/components/dashboard/EmployeeDashboard";

// ==========================================
// ROLE-BASED DASHBOARD PAGE
// ==========================================

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // ========================================
  // SESSION LOADING
  // ========================================

  if (!isInitialized) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto animate-spin text-blue-600" />
          <p className="mt-3 text-sm text-slate-500">
            Preparing your dashboard...
          </p>
        </div>
      </div>
    );
  }

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  if (!isAuthenticated || !user) {
    return null;
  }

  // ========================================
  // ROLE-BASED DASHBOARD RENDERING
  // ========================================

  switch (user.role) {
    case "ADMIN":
      return <AdminDashboard key={user.id} />;

    case "CLIENT":
      return <ClientDashboard key={user.id} />;

    case "EMPLOYEE":
      return <EmployeeDashboard key={user.id} />;

    default:
      return null;
  }
}
