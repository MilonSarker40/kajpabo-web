"use client";

import Link from "next/link";

import {
  ArrowLeft,
  BriefcaseBusiness,
  ShieldCheck,
  ShieldAlert,
  Loader2,
} from "lucide-react";

import JobForm from "@/components/jobs/JobForm";

import { useAuthStore } from "@/modules/auth/auth.store";

// ==========================================
// ROUTES
// ==========================================

const MANAGE_JOBS_URL = "/dashboard/client/jobs";

// ==========================================
// CREATE JOB PAGE
// ==========================================

export default function CreateJobPage() {
  // ========================================
  // AUTHENTICATION
  // ========================================

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  // ========================================
  // AUTHENTICATION LOADING
  // ========================================

  if (!isInitialized) {
    return (
      <div
        role="status"
        className="flex min-h-[60vh] flex-col items-center justify-center"
      >
        <Loader2 size={34} className="animate-spin text-indigo-600" />

        <p className="mt-4 text-sm font-medium text-slate-500">
          Preparing job posting...
        </p>
      </div>
    );
  }

  // ========================================
  // ROLE-BASED ACCESS CONTROL
  // ========================================

  if (!isAuthenticated || !user || user.role !== "CLIENT") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={30} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">Access Denied</h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Only Client accounts can create new job postings.
        </p>

        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="mx-auto w-full space-y-6 pb-10">
      {/* ======================================
          BACK NAVIGATION
      ====================================== */}

      <Link
        href={MANAGE_JOBS_URL}
        className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
      >
        <ArrowLeft
          size={17}
          className="transition-transform group-hover:-translate-x-1"
        />
        Back to Manage Jobs
      </Link>

      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <header className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/60 to-blue-50 p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4 sm:items-center">
          {/* PAGE ICON */}

          <div className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/15 sm:size-16">
            <BriefcaseBusiness size={28} />
          </div>

          {/* PAGE INFORMATION */}

          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Post a New Job
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Create a job opportunity, define your requirements and find the
              right candidates for your company.
            </p>
          </div>
        </div>
      </header>

      {/* ======================================
          ADMIN APPROVAL NOTICE
      ====================================== */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
          <ShieldCheck size={21} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-blue-900">
            Job Posting & Approval
          </h2>

          <p className="mt-1 text-xs leading-6 text-blue-700 sm:text-sm">
            Complete all required steps and submit your job for admin review.
            Once approved, your job will be published on the KajPabo
            marketplace.
          </p>
        </div>
      </div>

      {/* ======================================
          MULTI-STEP JOB POSTING FORM
      ====================================== */}

      <JobForm key={user.id} mode="create" />
    </section>
  );
}
