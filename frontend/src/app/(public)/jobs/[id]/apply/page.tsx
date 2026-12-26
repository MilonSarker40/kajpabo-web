"use client";

import { useEffect, useState } from "react";

import { useParams, useRouter } from "next/navigation";

import Link from "next/link";
import axios from "axios";

import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Building2,
  MapPin,
  CalendarDays,
  ShieldCheck,
  ChevronRight,
  FileText,
  Clock3,
} from "lucide-react";

// ==========================================
// API MODULES
// ==========================================

import jobApi from "@/modules/jobs/job.api";

import { resumeApi } from "@/modules/resume/resume.api";

import { applicationApi } from "@/modules/applications/application.api";

import { useAuthStore } from "@/modules/auth/auth.store";

// ==========================================
// COMPONENTS
// ==========================================

import ApplicationForm from "@/components/applications/ApplicationForm";

// ==========================================
// CONSTANTS
// ==========================================

import {
  canApplyForJob,
  formatEmploymentType,
  formatJobDate,
} from "@/modules/jobs/job.constants";

// ==========================================
// TYPES
// ==========================================

import type { Job } from "@/modules/jobs/job.types";

import type { ApplicationResume } from "@/modules/applications/application.types";

// ==========================================
// LOAD RESULT
// ==========================================

type LoadResult =
  | {
      status: "ready";
      job: Job;
      resumes: ApplicationResume[];
      resumeWarning: string;
    }
  | {
      status: "applied";
      job: Job;
    }
  | {
      status: "closed";
      job: Job;
    }
  | {
      status: "error";
      message: string;
    };

// ==========================================
// ROUTES
// ==========================================

const JOBS_PAGE = "/jobs";

const DASHBOARD_PAGE = "/dashboard";

const APPLICATIONS_PAGE = "/dashboard/employee/applications";

// ==========================================
// HELPERS
// ==========================================

function getApplyUrl(jobId: string): string {
  return `/jobs/${encodeURIComponent(jobId)}/apply`;
}

function getJobUrl(jobId: string): string {
  return `/jobs/${encodeURIComponent(jobId)}`;
}

function getLoginUrl(jobId: string): string {
  return `/login?redirect=${encodeURIComponent(getApplyUrl(jobId))}`;
}

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (error.response?.status === 404) {
      return "This job could not be found.";
    }

    if (error.response?.status === 403) {
      return "You do not have permission to access this application.";
    }

    if (error.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }
  }

  if (error instanceof Error && error.message && !axios.isAxiosError(error)) {
    return error.message;
  }

  return fallback;
}

function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

// ==========================================
// CURRENT EMPLOYEE VALIDATION
// ==========================================

function isCurrentEmployee(employeeId: string): boolean {
  const auth = useAuthStore.getState();

  return (
    auth.isAuthenticated &&
    auth.user?.role === "EMPLOYEE" &&
    auth.user.id === employeeId
  );
}

// ==========================================
// APPLY JOB PAGE
// ==========================================

export default function ApplyJobPage() {
  const params = useParams<{
    id: string;
  }>();

  const router = useRouter();

  const jobId = params.id;

  // ========================================
  // AUTHENTICATION
  // ========================================

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const employeeId =
    isInitialized && isAuthenticated && user?.role === "EMPLOYEE"
      ? user.id
      : null;

  // ========================================
  // AUTHENTICATION REDIRECT
  // ========================================

  useEffect(() => {
    if (!isInitialized || !jobId) {
      return;
    }

    // Guest user.

    if (!isAuthenticated || !user) {
      router.replace(getLoginUrl(jobId));

      return;
    }

    // Only employees can apply.

    if (user.role !== "EMPLOYEE") {
      router.replace(DASHBOARD_PAGE);
    }
  }, [isInitialized, isAuthenticated, user, jobId, router]);

  // ========================================
  // INVALID JOB ID
  // ========================================

  if (!jobId?.trim()) {
    return <ApplicationLoadError message="Invalid job identifier." />;
  }

  // ========================================
  // AUTH LOADING
  // ========================================

  if (!isInitialized) {
    return <ApplicationLoading message="Checking your login..." />;
  }

  // ========================================
  // REDIRECTING
  // ========================================

  if (!employeeId) {
    return <ApplicationLoading message="Redirecting..." />;
  }

  // ========================================
  // AUTHORIZED APPLICATION
  // ========================================

  // Reset all page data when the current
  // employee or route changes.

  return (
    <ApplyJobContent
      key={JSON.stringify([employeeId, jobId])}
      employeeId={employeeId}
      routeJobId={jobId}
    />
  );
}

// ==========================================
// APPLY JOB CONTENT
// ==========================================

function ApplyJobContent({
  employeeId,
  routeJobId,
}: {
  employeeId: string;
  routeJobId: string;
}) {
  const router = useRouter();

  // ========================================
  // LOCAL STATE
  // ========================================

  const [retry, setRetry] = useState(0);

  const [pageData, setPageData] = useState<{
    retry: number;
    result: LoadResult;
  } | null>(null);

  // ========================================
  // DERIVED STATE
  // ========================================

  const result = pageData?.retry === retry ? pageData.result : null;

  // ========================================
  // LOAD JOB APPLICATION DATA
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    function canUpdateState(): boolean {
      return (
        active && !controller.signal.aborted && isCurrentEmployee(employeeId)
      );
    }

    function finish(result: LoadResult): void {
      if (!canUpdateState()) {
        return;
      }

      setPageData({
        retry,
        result,
      });
    }

    async function loadApplicationData() {
      try {
        // ==================================
        // STEP 1: FETCH JOB DETAILS
        // ==================================

        // Supports Job ID or Slug.

        const job = await jobApi.getJob(routeJobId, {
          signal: controller.signal,
        });

        if (!canUpdateState()) {
          return;
        }

        if (!job?.id) {
          throw new Error("Invalid job information received.");
        }

        // ==================================
        // STEP 2: CHECK EXISTING APPLICATION
        // ==================================

        const applications = await applicationApi.getMyApplications();

        if (!canUpdateState()) {
          return;
        }

        if (!Array.isArray(applications)) {
          throw new Error("Unable to verify your existing applications.");
        }

        const alreadyApplied = applications.some(
          (application) =>
            application.jobId === job.id &&
            application.employeeId === employeeId,
        );

        if (alreadyApplied) {
          finish({
            status: "applied",
            job,
          });

          return;
        }

        // ==================================
        // STEP 3: CHECK JOB STATUS & DEADLINE
        // ==================================

        if (!canApplyForJob(job.status, job.applicationDeadline)) {
          finish({
            status: "closed",
            job,
          });

          return;
        }

        // ==================================
        // STEP 4: LOAD SAVED RESUMES
        // ==================================

        let resumes: ApplicationResume[] = [];

        let resumeWarning = "";

        try {
          const data = await resumeApi.getMyResumes();

          if (!canUpdateState()) {
            return;
          }

          if (!Array.isArray(data)) {
            throw new Error("Invalid resume list received.");
          }

          resumes = data.map((resume) => ({
            id: resume.id,

            title: resume.title,

            fileUrl: resume.fileUrl,

            isDefault: resume.isDefault,
          }));
        } catch (error) {
          if (!active || controller.signal.aborted) {
            return;
          }

          if (isUnauthorized(error)) {
            throw error;
          }

          // Resume selection is optional.

          resumeWarning =
            "Your saved resumes could not be loaded. You can reload the page before filling out the application, upload another resume if available, or continue without a resume.";
        }

        if (!canUpdateState()) {
          return;
        }

        // Recheck deadline after loading resumes.

        if (!canApplyForJob(job.status, job.applicationDeadline)) {
          finish({
            status: "closed",
            job,
          });

          return;
        }

        // ==================================
        // APPLICATION READY
        // ==================================

        finish({
          status: "ready",
          job,
          resumes,
          resumeWarning,
        });
      } catch (error) {
        if (!active || controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        // Expired authentication session.

        if (isUnauthorized(error)) {
          const auth = useAuthStore.getState();

          // Do not redirect a newly signed-in
          // account because of an old request.

          if (!auth.user || auth.user.id === employeeId) {
            router.replace(getLoginUrl(routeJobId));
          }

          return;
        }

        finish({
          status: "error",
          message: getErrorMessage(
            error,
            "Unable to load your job application. Please try again.",
          ),
        });
      }
    }

    void loadApplicationData();

    return () => {
      active = false;

      controller.abort();
    };
  }, [employeeId, routeJobId, retry, router]);

  // ========================================
  // LOADING
  // ========================================

  if (!result) {
    return <ApplicationLoading message="Preparing your job application..." />;
  }

  // ========================================
  // ERROR
  // ========================================

  if (result.status === "error") {
    return (
      <ApplicationLoadError
        message={result.message}
        onRetry={() => setRetry((previous) => previous + 1)}
      />
    );
  }

  const job = result.job;

  // ========================================
  // ALREADY APPLIED
  // ========================================

  if (result.status === "applied") {
    return <AlreadyAppliedState job={job} />;
  }

  // ========================================
  // CLOSED OR EXPIRED JOB
  // ========================================

  if (
    result.status === "closed" ||
    !canApplyForJob(job.status, job.applicationDeadline)
  ) {
    return <ApplicationClosedState job={job} />;
  }

  // ========================================
  // APPLICATION PAGE
  // ========================================

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
        {/* ==================================
            BREADCRUMB
        ================================== */}

        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-sm text-slate-500"
        >
          <Link href={JOBS_PAGE} className="transition hover:text-indigo-600">
            Jobs
          </Link>

          <ChevronRight size={14} />

          <Link
            href={getJobUrl(job.id)}
            className="max-w-[200px] truncate transition hover:text-indigo-600"
          >
            {job.title}
          </Link>

          <ChevronRight size={14} />

          <span aria-current="page" className="font-semibold text-slate-900">
            Apply
          </span>
        </nav>

        {/* ==================================
            JOB APPLICATION HEADER
        ================================== */}

        <ApplicationJobHeader job={job} />

        {/* ==================================
            RESUME LOADING WARNING
        ================================== */}

        {result.resumeWarning && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-600" />

            <div className="min-w-0">
              <p className="text-sm font-bold text-amber-900">
                Saved Resumes Unavailable
              </p>

              <p className="mt-1 text-sm leading-6 text-amber-800">
                {result.resumeWarning}
              </p>
            </div>
          </div>
        )}

        {/* ==================================
            APPLICATION FORM
        ================================== */}

        <ApplicationForm
          key={JSON.stringify([employeeId, job.id])}
          jobId={job.id}
          jobTitle={job.title}
          resumes={result.resumes}
        />
      </div>
    </div>
  );
}

// ==========================================
// APPLICATION JOB HEADER
// ==========================================

function ApplicationJobHeader({ job }: { job: Job }) {
  const companyName = job.company?.name || job.client?.name || "Employer";

  const location =
    job.district ||
    (job.employmentType === "REMOTE" ? "Remote" : "Not specified");

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/50 to-blue-50 p-5 shadow-sm sm:p-7">
      {/* BACKGROUND */}

      <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-indigo-200/25 blur-3xl" />

      <div className="relative">
        {/* JOB DETAILS LINK */}

        <Link
          href={getJobUrl(job.id)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
        >
          <ArrowLeft size={16} />
          Back to Job Details
        </Link>

        {/* APPLICATION INFORMATION */}

        <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/15">
              <BriefcaseBusiness size={27} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-indigo-600">
                Applying for
              </p>

              <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {job.title}
              </h1>

              {/* COMPANY */}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <Building2 size={15} />

                  {companyName}
                </span>

                {job.company?.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <ShieldCheck size={13} />
                    Verified Company
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* APPLICATION STATUS */}

          <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <span className="size-2 rounded-full bg-emerald-500" />
            Accepting Applications
          </span>
        </div>

        {/* JOB META */}

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-indigo-100 pt-5 text-sm text-slate-600">
          <span className="inline-flex items-center gap-2">
            <MapPin size={16} className="text-indigo-500" />

            {location}
          </span>

          <span className="inline-flex items-center gap-2">
            <BriefcaseBusiness size={16} className="text-indigo-500" />

            {formatEmploymentType(job.employmentType)}
          </span>

          {job.applicationDeadline && (
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={16} className="text-indigo-500" />
              Deadline: {formatJobDate(job.applicationDeadline)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

// ==========================================
// APPLICATION LOADING
// ==========================================

function ApplicationLoading({ message }: { message: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4 py-12">
      <div
        role="status"
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-9 text-center shadow-sm"
      >
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-indigo-50">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>

        <p className="mt-5 text-sm font-semibold text-slate-700">{message}</p>
      </div>
    </div>
  );
}

// ==========================================
// ERROR STATE
// ==========================================

function ApplicationLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4 py-12">
      <section
        role="alert"
        className="w-full max-w-xl rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm sm:p-10"
      >
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <AlertCircle size={34} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Unable to Load Application
        </h1>

        <p className="mt-3 break-words text-sm leading-6 text-slate-500">
          {message}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href={JOBS_PAGE}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Browse Jobs
          </Link>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

// ==========================================
// ALREADY APPLIED STATE
// ==========================================

function AlreadyAppliedState({ job }: { job: Job }) {
  const companyName = job.company?.name || job.client?.name || "Employer";

  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-4 py-14">
      <section className="w-full max-w-xl rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm sm:p-10">
        {/* SUCCESS ICON */}

        <div className="mx-auto flex size-20 items-center justify-center rounded-full border-4 border-emerald-100 bg-emerald-50 text-emerald-600">
          <CheckCircle2 size={40} />
        </div>

        {/* HEADING */}

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
          Already Applied
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          You have already submitted an application for this job. You can track
          its current status in My Applications.
        </p>

        {/* JOB INFORMATION */}

        <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4 text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BriefcaseBusiness size={21} />
            </div>

            <div className="min-w-0">
              <p className="break-words text-sm font-bold text-slate-900">
                {job.title}
              </p>

              <p className="mt-1 break-words text-xs text-slate-500">
                {companyName}
              </p>
            </div>
          </div>
        </div>

        {/* ACTIONS */}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={getJobUrl(job.id)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Job Details
          </Link>

          <Link
            href={APPLICATIONS_PAGE}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <FileText size={16} />
            My Applications
          </Link>
        </div>
      </section>
    </div>
  );
}

// ==========================================
// APPLICATION CLOSED STATE
// ==========================================

function ApplicationClosedState({ job }: { job: Job }) {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-4 py-14">
      <section className="w-full max-w-xl rounded-3xl border border-amber-100 bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Clock3 size={38} />
        </div>

        <h1 className="mt-6 text-2xl font-bold text-slate-900">
          Applications Closed
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          This job is no longer accepting new applications. You can explore
          other available job opportunities on KajPabo.
        </p>

        <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <p className="break-words font-semibold text-slate-900">
            {job.title}
          </p>

          {job.applicationDeadline && (
            <p className="mt-2 text-xs text-slate-500">
              Application Deadline: {formatJobDate(job.applicationDeadline)}
            </p>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={getJobUrl(job.id)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Job Details
          </Link>

          <Link
            href={JOBS_PAGE}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Browse Other Jobs
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
