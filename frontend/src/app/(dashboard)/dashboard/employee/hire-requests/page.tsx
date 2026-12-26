"use client";

import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import HireRequestList from "@/components/hire-requests/HireRequestList";
import { useAuthStore } from "@/modules/auth/auth.store";

export default function EmployeeHireRequestsPage() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // Wait for the auth store to finish restoring the current session.
  if (!isInitialized) {
    return (
      <div
        role="status"
        className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500"
      >
        <Loader2
          size={28}
          className="animate-spin text-indigo-600"
          aria-hidden="true"
        />
        Checking your account...
      </div>
    );
  }

  // The app's dashboard layout can handle the login redirect.
  if (!isAuthenticated || !user?.id) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-slate-200 bg-white p-8 text-center"
      >
        <h1 className="text-lg font-bold text-slate-900">Sign in required</h1>
        <p className="mt-2 text-sm text-slate-500">
          Please sign in to view your received hire requests.
        </p>
      </div>
    );
  }

  if (user.role !== "EMPLOYEE") {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
      >
        <AlertCircle size={21} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h1 className="font-semibold">Access denied</h1>
          <p className="mt-1 text-sm">Only employees can access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto w-full space-y-6 pb-10">
      <header className="flex min-w-0 items-start gap-3 sm:gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
          <Inbox size={24} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Received Hire Requests
          </h1>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Review project details, respond to clients and discuss accepted
            requests.
          </p>
        </div>
      </header>

      {/* The list owns fetching, filtering, refresh and request actions. */}
      <HireRequestList
        key={`EMPLOYEE:${user.id}`}
        role="EMPLOYEE"
        currentUserId={user.id}
      />
    </section>
  );
}
