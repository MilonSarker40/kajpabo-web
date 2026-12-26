"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import Link from "next/link";

import {
  Pencil,
  FilePenLine,
  ClipboardCheck,
  XCircle,
  Users,
  Loader2,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

import axios from "axios";
import { toast } from "sonner";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useJobStore } from "@/modules/jobs/job.store";

import {
  isJobPostingComplete,
  getJobEmploymentTypes,
  getJobWorkMode,
  getNextJobPostingStep,
  formatJobStatus,
  JOB_STATUS_STYLES,
} from "@/modules/jobs/job.constants";

import type { Job, JobStatus } from "@/modules/jobs/job.types";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface Props {
  job: Job;
}

interface JobActionsContentProps extends Props {
  clientId: string;
}

// ==========================================
// CONFIGURATION
// ==========================================

const APPLICANT_STATUSES: JobStatus[] = [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
  "CLOSED",
  "EXPIRED",
];

const CLOSABLE_STATUSES: JobStatus[] = ["PUBLISHED", "PENDING"];

// ==========================================
// BUTTON STYLES
// ==========================================

const BUTTON_STYLES = {
  base: `
    inline-flex shrink-0 items-center
    justify-center gap-2 whitespace-nowrap
    rounded-xl px-3.5 py-2.5
    text-xs font-semibold
    transition-all duration-200
    sm:text-sm
    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-indigo-500
    focus-visible:ring-offset-2
    disabled:cursor-not-allowed
    disabled:opacity-50
  `,

  primary: "bg-indigo-600 text-white hover:bg-indigo-700",

  success: "bg-emerald-600 text-white hover:bg-emerald-700",

  secondary:
    "border border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700",

  applicants:
    "border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100",

  danger: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
};

// ==========================================
// CURRENT CLIENT VALIDATION
// ==========================================

function isCurrentClient(clientId: string): boolean {
  const { user, isAuthenticated, isInitialized } = useAuthStore.getState();

  return (
    isInitialized &&
    isAuthenticated &&
    user?.role === "CLIENT" &&
    user.id === clientId
  );
}

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    const message = error.response?.data?.message;

    if (status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (status === 403) {
      return "You do not have permission to close this job.";
    }

    if (status === 404) {
      return "This job could not be found.";
    }

    if (status === 409) {
      return "The job status has changed. Refresh your jobs and try again.";
    }

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (!error.response) {
      return "Unable to connect to the server. Please check your connection.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to close this job. Please try again.";
}

// ==========================================
// MAIN JOB ACTIONS COMPONENT
// ==========================================

export default function JobActions({ job }: Props) {
  const user = useAuthStore((state) => state.user);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  if (!isInitialized || !isAuthenticated || !user) {
    return null;
  }

  // ========================================
  // CLIENT & OWNERSHIP CHECK
  // ========================================

  if (user.role !== "CLIENT" || user.id !== job.clientId) {
    return null;
  }

  // Reset local states when job or
  // authenticated account changes.

  return (
    <JobActionsContent
      key={`${user.id}:${job.id}`}
      clientId={user.id}
      job={job}
    />
  );
}

// ==========================================
// JOB ACTIONS CONTENT
// ==========================================

function JobActionsContent({ job, clientId }: JobActionsContentProps) {
  // ========================================
  // JOB STORE
  // ========================================

  const closeJob = useJobStore((state) => state.closeJob);

  const submitting = useJobStore((state) => state.submitting);

  const savingDraft = useJobStore((state) => state.savingDraft);

  const draftLoading = useJobStore((state) => state.draftLoading);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [closing, setClosing] = useState(false);

  const [closeError, setCloseError] = useState<string | null>(null);

  // Prevent duplicate close requests.

  const closeLockRef = useRef(false);

  // Native confirmation dialog.

  const dialogRef = useRef<HTMLDialogElement>(null);

  const dialogTitleId = useId();

  const dialogDescriptionId = useId();

  // ========================================
  // JOB STATUS
  // ========================================

  const isDraft = job.status === "DRAFT";

  const isPublished = job.status === "PUBLISHED";

  const isRejected = job.status === "REJECTED";

  // ========================================
  // JOB POSTING PROGRESS
  // ========================================

  const employmentComplete =
    getJobEmploymentTypes(job).length > 0 && Boolean(getJobWorkMode(job));

  const isComplete =
    isJobPostingComplete(job.completedSteps) && employmentComplete;

  const nextStep = employmentComplete
    ? getNextJobPostingStep(job.completedSteps)
    : 1;

  // ========================================
  // AVAILABLE ACTIONS
  // ========================================

  const canContinuePosting = isDraft;

  const canViewJob = isPublished;

  const canEdit = isPublished;

  const canResubmit = isRejected;

  const canViewApplicants = APPLICANT_STATUSES.includes(job.status);

  const canClose = CLOSABLE_STATUSES.includes(job.status);

  // ========================================
  // GLOBAL & LOCAL LOADING STATE
  // ========================================

  const isBusy = submitting || savingDraft || draftLoading || closing;

  // ========================================
  // JOB ROUTES
  // ========================================

  const encodedJobId = encodeURIComponent(job.id);

  const editHref = `/dashboard/client/jobs/${encodedJobId}/edit`;

  const applicantsHref = `/dashboard/client/jobs/${encodedJobId}/applications`;

  const publicHref = `/jobs/${encodedJobId}`;

  // ========================================
  // DISMISS INVALID CONFIRMATION
  // ========================================

  useEffect(() => {
    if (!canClose && !closing && dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [canClose, closing]);

  // ========================================
  // OPEN CONFIRMATION DIALOG
  // ========================================

  function openCloseConfirmation(): void {
    if (!canClose || isBusy || closeLockRef.current) {
      return;
    }

    if (!isCurrentClient(clientId)) {
      toast.error("Please sign in to your Client account.");

      return;
    }

    setCloseError(null);

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  // ========================================
  // DISMISS CONFIRMATION DIALOG
  // ========================================

  function dismissCloseConfirmation(): void {
    if (closing || closeLockRef.current) {
      return;
    }

    dialogRef.current?.close();

    setCloseError(null);
  }

  // ========================================
  // CLOSE JOB HANDLER
  // ========================================

  async function handleClose(): Promise<void> {
    // ======================================
    // PREVENT DUPLICATE SUBMISSIONS
    // ======================================

    if (!canClose || isBusy || closeLockRef.current) {
      return;
    }

    // ======================================
    // RECHECK AUTHENTICATION & OWNERSHIP
    // ======================================

    if (!isCurrentClient(clientId) || job.clientId !== clientId) {
      toast.error("You do not have permission to close this job.");

      return;
    }

    // ======================================
    // RECHECK STORE STATE
    // ======================================

    const store = useJobStore.getState();

    if (store.submitting || store.savingDraft || store.draftLoading) {
      return;
    }

    const latestJob =
      store.myJobs.find(
        (item) => item.id === job.id && item.clientId === clientId,
      ) ?? job;

    // Avoid closing a job whose status
    // has already changed locally.

    if (!CLOSABLE_STATUSES.includes(latestJob.status)) {
      setCloseError("This job can no longer be closed in its current status.");

      return;
    }

    // ======================================
    // START REQUEST
    // ======================================

    closeLockRef.current = true;

    setClosing(true);

    setCloseError(null);

    try {
      // The store also synchronizes the
      // updated job with the client job list.

      const updatedJob = await closeJob(job.id);

      // Ignore UI notifications from an
      // outdated authenticated account.

      if (!isCurrentClient(clientId)) {
        return;
      }

      // ====================================
      // VERIFY API RESPONSE
      // ====================================

      if (updatedJob.id !== job.id || updatedJob.clientId !== clientId) {
        throw new Error("Unexpected job response received.");
      }

      if (updatedJob.status !== "CLOSED") {
        throw new Error(
          `The job status is ${formatJobStatus(
            updatedJob.status,
          )}. The job was not closed.`,
        );
      }

      // ====================================
      // SUCCESS
      // ====================================

      toast.success("Job closed successfully.", {
        description: "This job is no longer accepting new applications.",
      });

      // Close after successful API response.

      dialogRef.current?.close();
    } catch (error) {
      if (!isCurrentClient(clientId)) {
        return;
      }

      const message = getErrorMessage(error);

      // Keep the modal open for retry.

      setCloseError(message);

      toast.error(message);
    } finally {
      closeLockRef.current = false;

      setClosing(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <>
      <div
        aria-busy={isBusy}
        className="flex flex-wrap items-center justify-start gap-2 sm:justify-end"
      >
        {/* ==================================
            DRAFT: CONTINUE POSTING
        ================================== */}

        {canContinuePosting && (
          <ActionLink
            href={editHref}
            disabled={isBusy}
            title={
              isComplete
                ? "Review your job before submitting"
                : `Continue from Step ${nextStep}`
            }
            className={
              isComplete ? BUTTON_STYLES.success : BUTTON_STYLES.primary
            }
          >
            {isComplete ? (
              <ClipboardCheck size={16} />
            ) : (
              <FilePenLine size={16} />
            )}

            {isComplete ? "Review & Submit" : "Continue Posting"}

            <ArrowRight size={15} />
          </ActionLink>
        )}

        {/* ==================================
            VIEW PUBLIC JOB
        ================================== */}

        {canViewJob && (
          <ActionLink
            href={publicHref}
            disabled={isBusy}
            title="View the published job"
            className={BUTTON_STYLES.secondary}
          >
            <ExternalLink size={15} />
            View Job
          </ActionLink>
        )}

        {/* ==================================
            VIEW APPLICANTS
        ================================== */}

        {canViewApplicants && (
          <ActionLink
            href={applicantsHref}
            disabled={isBusy}
            title="View and manage job applicants"
            className={BUTTON_STYLES.applicants}
          >
            <Users size={16} />
            Applicants
          </ActionLink>
        )}

        {/* ==================================
            EDIT PUBLISHED JOB
        ================================== */}

        {canEdit && (
          <ActionLink
            href={editHref}
            disabled={isBusy}
            title="Edit this job posting"
            className={BUTTON_STYLES.secondary}
          >
            <Pencil size={15} />
            Edit Job
          </ActionLink>
        )}

        {/* ==================================
            REJECTED: EDIT & RESUBMIT
        ================================== */}

        {canResubmit && (
          <ActionLink
            href={editHref}
            disabled={isBusy}
            title="Update your job using admin feedback"
            className={BUTTON_STYLES.primary}
          >
            <RefreshCw size={15} />
            Edit & Resubmit
          </ActionLink>
        )}

        {/* ==================================
            CLOSE JOB
        ================================== */}

        {canClose && (
          <button
            type="button"
            onClick={openCloseConfirmation}
            disabled={isBusy}
            title="Close this job posting"
            aria-haspopup="dialog"
            className={`${BUTTON_STYLES.base} ${BUTTON_STYLES.danger}`}
          >
            {closing ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <XCircle size={16} />
            )}

            {closing ? "Closing..." : "Close Job"}
          </button>
        )}
      </div>

      {/* ======================================
          CLOSE CONFIRMATION DIALOG
      ====================================== */}

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescriptionId}
        onCancel={(event) => {
          if (closing || closeLockRef.current) {
            event.preventDefault();
          }
        }}
        onClose={() => {
          setCloseError(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dismissCloseConfirmation();
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-left shadow-2xl outline-none backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <div aria-busy={closing} className="p-5 sm:p-6">
          {/* ==================================
              MODAL HEADER
          ================================== */}

          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <AlertTriangle size={24} />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id={dialogTitleId}
                className="text-lg font-bold text-slate-900 sm:text-xl"
              >
                Close Job Posting?
              </h2>

              <p className="mt-1.5 text-sm leading-6 text-slate-500">
                Are you sure you want to close this job?
              </p>
            </div>
          </div>

          {/* ==================================
              JOB INFORMATION
          ================================== */}

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Job Position</p>

            <p className="mt-1 break-words text-sm font-bold text-slate-900">
              {job.title || "Untitled Job"}
            </p>

            {job.company?.name && (
              <p className="mt-1 break-words text-xs text-slate-500">
                {job.company.name}
              </p>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <span className="text-xs font-medium text-slate-500">
                Current Status
              </span>

              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  JOB_STATUS_STYLES[job.status] || "bg-slate-200 text-slate-700"
                }`}
              >
                {formatJobStatus(job.status)}
              </span>
            </div>
          </div>

          {/* ==================================
              CLOSING WARNING
          ================================== */}

          <div
            id={dialogDescriptionId}
            className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
          >
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-amber-600"
            />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-amber-800">
                Before you close this job
              </p>

              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-5 text-amber-700">
                <li>This job will stop accepting new applications.</li>

                <li>Existing applications will remain available for review.</li>

                <li>Reopening is not currently available.</li>
              </ul>
            </div>
          </div>

          {/* ==================================
              CLOSE REQUEST ERROR
          ================================== */}

          {closeError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-600" />

              <p className="min-w-0 break-words text-xs leading-5 text-red-700">
                {closeError}
              </p>
            </div>
          )}

          {/* ==================================
              MODAL FOOTER
          ================================== */}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {/* CANCEL BUTTON */}

            <button
              type="button"
              autoFocus
              onClick={dismissCloseConfirmation}
              disabled={closing}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            {/* CONFIRM CLOSE BUTTON */}

            <button
              type="button"
              onClick={() => void handleClose()}
              disabled={isBusy || !canClose}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {closing ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <XCircle size={17} />
              )}

              {closing
                ? "Closing Job..."
                : closeError
                  ? "Try Again"
                  : "Confirm Close"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

// ==========================================
// REUSABLE ACTION LINK PROPS
// ==========================================

interface ActionLinkProps {
  href: string;

  title?: string;

  disabled?: boolean;

  className: string;

  children: ReactNode;
}

// ==========================================
// REUSABLE ACTION LINK
// ==========================================

function ActionLink({
  href,

  title,

  disabled = false,

  className,

  children,
}: ActionLinkProps) {
  const classes = `${BUTTON_STYLES.base} ${className}`;

  // An actual disabled button prevents
  // navigation during active job operations.

  if (disabled) {
    return (
      <button type="button" disabled title={title} className={classes}>
        {children}
      </button>
    );
  }

  return (
    <Link href={href} title={title} className={classes}>
      {children}
    </Link>
  );
}
