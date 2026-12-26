"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import axios from "axios";

import {
  ArrowLeft,
  Loader2,
  FileEdit,
  AlertCircle,
  BriefcaseBusiness,
  ShieldCheck,
  ShieldAlert,
  ClipboardCheck,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";

import { jobApi } from "@/modules/jobs/job.api";

import {
  getNextJobPostingStep,
  isJobPostingComplete,
  JOB_POSTING_STEPS,
} from "@/modules/jobs/job.constants";

import type { Job, JobStatus } from "@/modules/jobs/job.types";

import JobForm from "@/components/jobs/JobForm";

import JobStatusBadge from "@/components/jobs/JobStatusBadge";

// ==========================================
// CONFIGURATION
// ==========================================

const JOBS_PAGE = "/dashboard/client/jobs";

const EDITABLE_STATUSES: JobStatus[] = ["DRAFT", "REJECTED", "PUBLISHED"];

// ==========================================
// TYPES
// ==========================================

interface EditJobContentProps {
  jobId: string;
  clientId: string;
}

type JobLoadState =
  | {
      status: "loading";
    }
  | {
      status: "success";
      job: Job;
    }
  | {
      status: "not-found";
    }
  | {
      status: "error";
      message: string;
    };

// ==========================================
// SHARED BUTTON STYLES
// ==========================================

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200";

const SECONDARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400";

// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (!error.response) {
      return (
        "Unable to connect to the server. " +
        "Please check your connection and try again."
      );
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Could not load your job information.";
}

// ==========================================
// CURRENT CLIENT VALIDATION
// ==========================================

function isCurrentClient(clientId: string): boolean {
  const { user, isAuthenticated } = useAuthStore.getState();

  return isAuthenticated && user?.role === "CLIENT" && user.id === clientId;
}

// ==========================================
// LOADING STATE
// ==========================================

function JobLoadingState({
  message = "Loading job information...",
}: {
  message?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-blue-50">
        <Loader2 size={32} className="animate-spin text-blue-600" />
      </div>

      <h2 className="mt-5 text-lg font-bold text-slate-900">Please Wait</h2>

      <p className="mt-2 text-center text-sm text-slate-500">{message}</p>
    </div>
  );
}

// ==========================================
// REUSABLE PAGE STATE
// ==========================================

interface PageStateProps {
  title: string;

  message: string;

  icon: LucideIcon;

  iconStyle?: string;

  onRetry?: () => void;

  backHref?: string;

  backLabel?: string;
}

function PageState({
  title,
  message,
  icon: Icon,
  iconStyle = "bg-slate-100 text-slate-400",
  onRetry,
  backHref = JOBS_PAGE,
  backLabel = "Back to My Jobs",
}: PageStateProps) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:py-14">
      <div
        className={`mx-auto flex size-20 items-center justify-center rounded-3xl ${iconStyle}`}
      >
        <Icon size={36} />
      </div>

      <h1 className="mt-5 text-xl font-bold text-slate-900">{title}</h1>

      <p className="mx-auto mt-3 max-w-md break-words text-sm leading-6 text-slate-500">
        {message}
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button type="button" onClick={onRetry} className={PRIMARY_BUTTON}>
            <RefreshCw size={17} />
            Try Again
          </button>
        )}

        <Link
          href={backHref}
          className={onRetry ? SECONDARY_BUTTON : PRIMARY_BUTTON}
        >
          <ArrowLeft size={17} />

          {backLabel}
        </Link>
      </div>
    </div>
  );
}

// ==========================================
// JOB NOT FOUND
// ==========================================

function JobNotFoundState() {
  return (
    <PageState
      title="Job Not Found"
      message="This job does not exist or does not belong to your account."
      icon={BriefcaseBusiness}
    />
  );
}

// ==========================================
// ACCESS DENIED
// ==========================================

function AccessDeniedState() {
  return (
    <PageState
      title="Access Denied"
      message="Only Client accounts can create or edit job postings."
      icon={ShieldAlert}
      iconStyle="bg-red-50 text-red-600"
      backHref="/dashboard"
      backLabel="Back to Dashboard"
    />
  );
}

// ==========================================
// EDITING RESTRICTED STATE
// ==========================================

function EditingRestrictedState({ status }: { status: JobStatus }) {
  const message =
    status === "PENDING"
      ? "This job is currently waiting for admin approval. Editing is not available while the job is under review."
      : status === "CLOSED"
        ? "This job has been closed and can no longer be edited."
        : status === "EXPIRED"
          ? "The application deadline for this job has expired. Editing is not available."
          : "This job cannot be edited in its current status.";

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
      <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-amber-50 text-amber-600">
        <LockKeyhole size={36} />
      </div>

      <h1 className="mt-5 text-xl font-bold text-slate-900">
        Editing Is Not Available
      </h1>

      <div className="mt-3 flex justify-center">
        <JobStatusBadge status={status} />
      </div>

      <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-slate-500">
        {message}
      </p>

      <Link href={JOBS_PAGE} className={`mt-6 ${PRIMARY_BUTTON}`}>
        <ArrowLeft size={17} />
        Back to My Jobs
      </Link>
    </div>
  );
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function EditJobPage() {
  const params = useParams<{ id: string }>();

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const jobId = typeof params.id === "string" ? params.id.trim() : "";

  // ========================================
  // WAIT FOR AUTH INITIALIZATION
  // ========================================

  if (!isInitialized) {
    return <JobLoadingState message="Checking your session..." />;
  }

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  if (!isAuthenticated || !user) {
    return (
      <PageState
        title="Login Required"
        message="Please sign in to your Client account to edit this job."
        icon={LockKeyhole}
        iconStyle="bg-blue-50 text-blue-600"
        backHref="/login"
        backLabel="Sign In"
      />
    );
  }

  // ========================================
  // CLIENT ROLE CHECK
  // ========================================

  if (user.role !== "CLIENT") {
    return <AccessDeniedState />;
  }

  // ========================================
  // JOB ID VALIDATION
  // ========================================

  if (!jobId) {
    return <JobNotFoundState />;
  }

  // Reset page state if the job or
  // authenticated account changes.

  return (
    <EditJobContent
      key={`${user.id}:${jobId}`}
      jobId={jobId}
      clientId={user.id}
    />
  );
}

// ==========================================
// EDIT JOB CONTENT
// ==========================================

function EditJobContent({ jobId, clientId }: EditJobContentProps) {
  // ========================================
  // LOCAL STATE
  // ========================================

  const [loadState, setLoadState] = useState<JobLoadState>({
    status: "loading",
  });

  const [retryCount, setRetryCount] = useState(0);

  // ========================================
  // LOAD CLIENT-OWNED JOB
  // ========================================

  useEffect(() => {
    let active = true;

    async function loadJob() {
      if (!isCurrentClient(clientId)) {
        return;
      }

      setLoadState({
        status: "loading",
      });

      try {
        // Use the authenticated client's jobs API.
        //
        // Do not use the public details endpoint,
        // because it may exclude draft and
        // rejected jobs.

        const jobs = await jobApi.getMyJobs();

        // Ignore outdated responses after
        // navigation or account changes.

        if (!active || !isCurrentClient(clientId)) {
          return;
        }

        // ==================================
        // FIND JOB AND VERIFY OWNERSHIP
        // ==================================

        const selectedJob = jobs.find(
          (job) => job.id === jobId && job.clientId === clientId,
        );

        if (!selectedJob) {
          setLoadState({
            status: "not-found",
          });

          return;
        }

        // ==================================
        // SUCCESS
        // ==================================

        setLoadState({
          status: "success",

          job: selectedJob,
        });
      } catch (error) {
        if (!active || !isCurrentClient(clientId)) {
          return;
        }

        // Do not expose information about
        // inaccessible jobs.

        if (
          axios.isAxiosError(error) &&
          (error.response?.status === 403 || error.response?.status === 404)
        ) {
          setLoadState({
            status: "not-found",
          });

          return;
        }

        setLoadState({
          status: "error",

          message: getErrorMessage(error),
        });
      }
    }

    void loadJob();

    return () => {
      active = false;
    };
  }, [jobId, clientId, retryCount]);

  // ========================================
  // RETRY REQUEST
  // ========================================

  function handleRetry() {
    setLoadState({
      status: "loading",
    });

    setRetryCount((previous) => previous + 1);
  }

  // ========================================
  // LOADING STATE
  // ========================================

  if (loadState.status === "loading") {
    return <JobLoadingState />;
  }

  // ========================================
  // ERROR STATE
  // ========================================

  if (loadState.status === "error") {
    return (
      <PageState
        title="Unable to Load Job"
        message={loadState.message}
        icon={AlertCircle}
        iconStyle="bg-red-50 text-red-500"
        onRetry={handleRetry}
      />
    );
  }

  // ========================================
  // NOT FOUND STATE
  // ========================================

  if (loadState.status === "not-found") {
    return <JobNotFoundState />;
  }

  const job = loadState.job;

  // ========================================
  // FINAL OWNERSHIP CHECK
  // ========================================

  if (job.id !== jobId || job.clientId !== clientId) {
    return <JobNotFoundState />;
  }

  // ========================================
  // JOB STATUS VALIDATION
  // ========================================

  if (!EDITABLE_STATUSES.includes(job.status)) {
    return <EditingRestrictedState status={job.status} />;
  }

  // ========================================
  // JOB PROGRESS INFORMATION
  // ========================================

  const isDraft = job.status === "DRAFT";

  const isComplete = isJobPostingComplete(job.completedSteps);

  const nextStep = getNextJobPostingStep(job.completedSteps);

  const nextStepInformation = JOB_POSTING_STEPS.find(
    (step) => step.id === nextStep,
  );

  // ========================================
  // DYNAMIC PAGE CONTENT
  // ========================================

  const pageTitle = isDraft
    ? isComplete
      ? "Review Job Posting"
      : "Continue Job Posting"
    : job.status === "REJECTED"
      ? "Revise Job Posting"
      : "Edit Job";

  const pageDescription = isDraft
    ? isComplete
      ? "Review your saved information and submit for admin approval."
      : "Continue creating your job from the last saved step."
    : job.status === "REJECTED"
      ? "Update your job information based on admin feedback."
      : "Update your existing job information.";

  const PageIcon = isDraft && isComplete ? ClipboardCheck : FileEdit;

  // ========================================
  // MAIN RENDER
  // ========================================

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <header className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 sm:size-14 sm:rounded-2xl">
          <PageIcon size={26} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {pageTitle}
            </h1>

            <JobStatusBadge status={job.status} />
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {pageDescription}
          </p>
        </div>
      </header>

      {/* ======================================
          CURRENT JOB SUMMARY
      ====================================== */}

      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <BriefcaseBusiness size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-500">Current Job</p>

          <h2 className="mt-1 break-words font-bold text-slate-900">
            {job.title || "Untitled Job"}
          </h2>

          {job.company?.name && (
            <p className="mt-1 break-words text-sm text-slate-500">
              {job.company.name}
            </p>
          )}
        </div>
      </div>

      {/* ======================================
          INCOMPLETE DRAFT
      ====================================== */}

      {isDraft && !isComplete && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
          <FileEdit size={21} className="mt-0.5 shrink-0 text-blue-600" />

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-blue-900">
              Saved Draft Found
            </h2>

            <p className="mt-1 text-sm leading-6 text-blue-700">
              Your previous information has been saved. Continue from Step{" "}
              {nextStep}
              {nextStepInformation ? `: ${nextStepInformation.title}` : ""}.
            </p>
          </div>
        </div>
      )}

      {/* ======================================
          COMPLETED DRAFT
      ====================================== */}

      {isDraft && isComplete && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <ClipboardCheck
            size={22}
            className="mt-0.5 shrink-0 text-emerald-600"
          />

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-emerald-900">
              Ready for Final Review
            </h2>

            <p className="mt-1 text-sm leading-6 text-emerald-700">
              All required job posting steps have been saved. Review your
              information and submit for admin approval.
            </p>
          </div>
        </div>
      )}

      {/* ======================================
          REJECTED JOB FEEDBACK
      ====================================== */}

      {job.status === "REJECTED" && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertCircle size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-red-900">Admin Feedback</h2>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-red-700">
              {job.rejectionReason?.trim() ||
                "No specific rejection reason was provided."}
            </p>

            <p className="mt-3 text-xs leading-5 text-red-600">
              Update the required information before resubmitting this job for
              admin review.
            </p>
          </div>
        </div>
      )}

      {/* ======================================
          PUBLISHED JOB WARNING
      ====================================== */}

      {job.status === "PUBLISHED" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <ShieldCheck size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-amber-900">Published Job Update</h2>

            <p className="mt-2 text-sm leading-6 text-amber-800">
              Updating this published job may require admin approval again
              before the updated information becomes publicly available.
            </p>
          </div>
        </div>
      )}

      {/* ======================================
          JOB POSTING FORM
      ====================================== */}

      <JobForm key={`${clientId}:${job.id}`} mode="edit" initialJob={job} />
    </section>
  );
}
