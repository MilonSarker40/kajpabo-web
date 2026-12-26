"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  Loader2,
  Send,
} from "lucide-react";

import HireRequestList from "@/components/hire-requests/HireRequestList";
import { useAuthStore } from "@/modules/auth/auth.store";

export default function ClientHireRequestsPage() {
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
          Please sign in to view your hire requests.
        </p>
      </div>
    );
  }

  if (user.role !== "CLIENT") {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
      >
        <AlertCircle size={21} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h1 className="font-semibold">Access denied</h1>
          <p className="mt-1 text-sm">Only clients can access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto w-full space-y-6 pb-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <Send size={23} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              My Hire Requests
            </h1>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Track your hiring requests and connect with professionals who
              accept your projects.
            </p>
          </div>
        </div>

        <Link
          href="/skills"
          className="inline-flex w-fit shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <BriefcaseBusiness size={17} aria-hidden="true" />
          Browse Services
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </header>

      {/* The list owns fetching, filtering, refresh and request actions. */}
      <HireRequestList
        key={`CLIENT:${user.id}`}
        role="CLIENT"
        currentUserId={user.id}
      />
    </section>
  );
}
